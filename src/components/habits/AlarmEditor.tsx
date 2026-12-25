import { useState } from 'react';
import { StyleSheet, Switch, TextInput, View } from 'react-native';
import { useAlarmStatus } from '../../hooks/useAlarmStatus';
import { alarmsSupported } from '../../services/alarms';
import { usePrefsStore } from '../../store/usePrefsStore';
import { useTheme } from '../../theme/ThemeProvider';
import { fonts, radius, spacing } from '../../theme/tokens';
import type { Alarm, AlarmSoundId, CustomAlarmSound, Frequency, HabitIcon, Weekday } from '../../types';
import { DEFAULT_ALARM_SOUND } from '../../types';
import {
  DEFAULT_ALARM_TIME,
  alarmDaysLabel,
  alarmNotificationBody,
  alarmRepeatLabel,
  alarmSummary,
  defaultAlarmDays,
  formatAlarmTime,
  nextAlarmLabel,
  sortDays
} from '../../utils/alarm';
import { alarmSoundDisplayName } from '../../utils/alarmSounds';
import { AppText } from '../ui/AppText';
import { Button } from '../ui/Button';
import { Chip } from '../ui/Chip';
import { GlassSurface } from '../ui/GlassSurface';
import { Icon } from '../ui/Icon';
import { AlarmClockPicker } from './AlarmClockPicker';
import { AlarmSoundPicker } from './AlarmSoundPicker';
import { WeekdayPicker } from './WeekdayPicker';

const PRESETS: { label: string; days: Weekday[] }[] = [
  { label: 'Every day', days: [0, 1, 2, 3, 4, 5, 6] },
  { label: 'Weekdays', days: [1, 2, 3, 4, 5] },
  { label: 'Weekends', days: [0, 6] }
];

const REPEAT_PRESETS = [
  { label: 'Off', minutes: null },
  { label: '3 hours', minutes: 180 },
  { label: '4 hours', minutes: 240 },
  { label: '6 hours', minutes: 360 },
  { label: '8 hours', minutes: 480 },
  { label: '12 hours', minutes: 720 }
] as const;

export interface AlarmEditorProps {
  value: Alarm | null;
  onChange: (alarm: Alarm | null) => void;
  frequency: Frequency;
  habitName?: string;
  habitNotes?: string;
  habitIcon?: HabitIcon;
  habitColor?: string;
}

export function AlarmEditor({
  value,
  onChange,
  frequency,
  habitName = '',
  habitNotes = '',
  habitIcon = 'alarm-outline' as HabitIcon,
  habitColor
}: AlarmEditorProps) {
  const { colors } = useTheme();
  const defaultSound = usePrefsStore((state) => state.prefs.defaultAlarmSound);
  const defaultCustomSound = usePrefsStore((state) => state.prefs.customAlarmSound);
  const supported = alarmsSupported();
  const {
    granted,
    canAskAgain,
    platformAlarmGranted,
    setup,
    request: requestPermission,
    openSettings
  } = useAlarmStatus();
  const [repeatIntervalDraft, setRepeatIntervalDraft] = useState<{ minutes: number | null; text: string } | null>(
    null
  );
  const repeatIntervalMinutes = value?.repeatIntervalMinutes ?? null;
  const repeatInterval =
    repeatIntervalDraft?.minutes === repeatIntervalMinutes
      ? repeatIntervalDraft.text
      : repeatIntervalMinutes
        ? String(repeatIntervalMinutes / 60)
        : '';

  const blocked = supported && !granted && !canAskAgain && !platformAlarmGranted;
  const setupItems = setup.filter((item) => item.id !== 'notifications');
  const needsSetup = supported && (granted || platformAlarmGranted) && setupItems.length > 0;

  const enable = async (): Promise<void> => {
    if (!supported) return;
    const grantedNow = await requestPermission();
    if (!grantedNow) return;
    onChange({
      times: [value?.times[0] ?? DEFAULT_ALARM_TIME],
      days: value && value.days.length > 0 ? value.days : defaultAlarmDays(frequency),
      repeatIntervalMinutes: value?.repeatIntervalMinutes ?? null,
      sound: value?.sound ?? defaultSound,
      customSound: value?.customSound !== undefined ? value.customSound : defaultCustomSound
    });
  };

  const disable = (): void => {
    onChange(null);
  };

  const changeDays = (days: Weekday[]): void => {
    if (!value || days.length === 0) return;
    onChange({ ...value, times: [value.times[0] ?? DEFAULT_ALARM_TIME], days: sortDays(days) });
  };

  const changeSound = (sound: AlarmSoundId): void => {
    if (!value) return;
    onChange({ ...value, times: [value.times[0] ?? DEFAULT_ALARM_TIME], sound });
  };

  const changeCustomSound = (customSound: CustomAlarmSound | null): void => {
    if (!value) return;
    onChange({ ...value, times: [value.times[0] ?? DEFAULT_ALARM_TIME], customSound });
  };

  const changeTime = (time: string): void => {
    if (!value) return;
    onChange({ ...value, times: [time] });
  };

  const changeRepeatInterval = (text: string): void => {
    if (!value) return;
    const sanitized = text.replace(/[^\d.]/g, '');
    const decimalIndex = sanitized.indexOf('.');
    const digits =
      decimalIndex === -1
        ? sanitized
        : `${sanitized.slice(0, decimalIndex)}.${sanitized.slice(decimalIndex + 1).replace(/\./g, '').slice(0, 2)}`;
    const hours = Number(digits);
    const minutes = Math.round(hours * 60);
    const valid = digits.length > 0 && Number.isFinite(hours) && minutes >= 180 && minutes <= 720;
    setRepeatIntervalDraft({ minutes: valid ? minutes : null, text: digits });
    onChange({
      ...value,
      times: [value.times[0] ?? DEFAULT_ALARM_TIME],
      repeatIntervalMinutes: valid ? minutes : null
    });
  };

  const selectRepeatInterval = (minutes: number | null): void => {
    if (!value) return;
    setRepeatIntervalDraft({ minutes, text: minutes === null ? '' : String(minutes / 60) });
    onChange({
      ...value,
      times: [value.times[0] ?? DEFAULT_ALARM_TIME],
      repeatIntervalMinutes: minutes
    });
  };

  const startTime = value?.times[0] ?? DEFAULT_ALARM_TIME;
  const activeSound = value?.sound ?? DEFAULT_ALARM_SOUND;
  const activeCustomSound = value?.customSound ?? null;
  const soundName = alarmSoundDisplayName(activeSound, activeCustomSound);
  const previewTitle = habitName.trim() || 'Habit reminder';
  const previewBody = alarmNotificationBody(habitNotes);
  const accent = habitColor ?? colors.primary;

  return (
    <View style={styles.wrapper}>
      <View style={styles.header}>
        <View style={styles.headerCopy}>
          <AppText variant="heading">Alarm</AppText>
          <AppText variant="caption" tone="textMuted">
            {value
              ? alarmSummary(value)
              : 'A timed habit alarm. Habitly will guide you through the system access it needs.'}
          </AppText>
        </View>
        <Switch
          value={value !== null}
          disabled={!supported}
          onValueChange={(next) => {
            if (next) void enable();
            else disable();
          }}
          trackColor={{ false: colors.elevated, true: colors.primary }}
          thumbColor={colors.textPrimary}
          ios_backgroundColor={colors.elevated}
        />
      </View>

      {!supported ? (
        <AppText variant="caption" tone="warning">
          Alarms ring in the iOS and Android app. This web build only previews the form.
        </AppText>
      ) : null}

      {value ? (
        <>
          <View style={styles.timeEntry}>
            <AppText variant="bodyStrong">Start time</AppText>
            <AlarmClockPicker time={startTime} onChange={changeTime} />
          </View>

          <View style={styles.repeatBox}>
            <AppText variant="bodyStrong">Repeat interval</AppText>
            <AppText variant="caption" tone="textMuted">
              Starts at {formatAlarmTime(startTime)} and repeats until midnight. Choose Off to ring once.
            </AppText>
            <View style={styles.presets}>
              {REPEAT_PRESETS.map((preset) => (
                <Chip
                  key={preset.label}
                  label={preset.label}
                  selected={
                    preset.minutes === null
                      ? value.repeatIntervalMinutes == null
                      : value.repeatIntervalMinutes === preset.minutes
                  }
                  color={colors.primary}
                  onPress={() => selectRepeatInterval(preset.minutes)}
                />
              ))}
            </View>
            <GlassSurface tone="elevated" style={styles.intervalInputWrap}>
              <TextInput
                value={repeatInterval}
                onChangeText={changeRepeatInterval}
                keyboardType="decimal-pad"
                placeholder="Custom"
                placeholderTextColor={colors.textMuted}
                selectionColor={colors.primary}
                style={[styles.intervalInput, { color: colors.textPrimary }]}
                accessibilityLabel="Custom repeat interval in hours"
              />
              <AppText variant="caption" tone="textMuted">hours</AppText>
            </GlassSurface>
            {repeatInterval.length > 0 &&
            (!Number.isFinite(Number(repeatInterval)) ||
              Number(repeatInterval) * 60 < 180 ||
              Number(repeatInterval) * 60 > 720) ? (
              <AppText variant="caption" tone="warning">Choose an interval from 3 to 12 hours.</AppText>
            ) : null}
          </View>

          <View style={styles.presets}>
            {PRESETS.map((preset) => (
              <Chip
                key={preset.label}
                label={preset.label}
                selected={alarmDaysLabel(value.days) === preset.label}
                color={colors.primary}
                onPress={() => changeDays(preset.days)}
              />
            ))}
          </View>

          <WeekdayPicker value={value.days} onChange={changeDays} />

          <AlarmSoundPicker
            sound={activeSound}
            customSound={activeCustomSound}
            onChangeSound={changeSound}
            onChangeCustomSound={changeCustomSound}
          />

          <GlassSurface tone="elevated" style={styles.previewCard}>
            <View style={styles.previewMeta}>
              <View style={[styles.previewIcon, { backgroundColor: `${accent}22` }]}>
                <Icon name={habitIcon} size={14} color={accent} />
              </View>
              <AppText variant="caption" tone="textMuted" style={styles.previewMetaText} numberOfLines={1}>
                Notification preview · {formatAlarmTime(startTime)}
                {alarmRepeatLabel(value.repeatIntervalMinutes)
                  ? ` · ${alarmRepeatLabel(value.repeatIntervalMinutes)}`
                  : ''}{' '}
                · {soundName}
              </AppText>
            </View>
            <AppText variant="bodyStrong" numberOfLines={1}>
              {previewTitle}
            </AppText>
            <AppText variant="caption" tone="textSecondary" numberOfLines={2}>
              {previewBody}
            </AppText>
            <AppText variant="caption" tone="primary">
              Action: Mark done
            </AppText>
          </GlassSurface>

          <AppText variant="caption" tone="textSecondary">
            Next alarm {nextAlarmLabel(value)} with {soundName}. Alarms follow the days above, not the habit
            schedule.
          </AppText>
        </>
      ) : null}

      {blocked && supported ? (
        <View style={styles.blockedBox}>
          <AppText variant="caption" tone="warning">
            Notifications are blocked for Habitly. Open system settings to re-enable them.
          </AppText>
          <Button
            label="Open system settings"
            icon="open-outline"
            variant="secondary"
            compact
            onPress={() => void openSettings('notifications')}
          />
        </View>
      ) : null}

      {needsSetup
        ? setupItems.map((item) => (
            <GlassSurface key={item.id} tone="elevated" style={styles.setupNotice}>
              <View style={styles.setupCopy}>
                <AppText variant="bodyStrong">{item.title}</AppText>
                <AppText variant="caption" tone="textMuted">
                  {item.description}
                </AppText>
              </View>
              <Button
                label={item.actionLabel}
                icon={item.id === 'alarms' ? 'timer-outline' : 'open-outline'}
                variant="secondary"
                compact
                onPress={() => void openSettings(item.id)}
              />
            </GlassSurface>
          ))
        : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: { gap: spacing.md },
  header: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  headerCopy: { flex: 1, gap: 2 },
  presets: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  repeatBox: { gap: spacing.xs },
  intervalInputWrap: {
    alignSelf: 'flex-start',
    minWidth: 150,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    borderRadius: radius.sm,
    paddingHorizontal: spacing.md
  },
  intervalInput: { minWidth: 52, paddingVertical: spacing.sm, fontFamily: fonts.regular, fontSize: 16, textAlign: 'center' },
  timeEntry: { gap: spacing.sm },
  previewCard: {
    gap: spacing.xs,
    padding: spacing.md,
    borderRadius: radius.md,
  },
  previewMeta: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  previewIcon: {
    width: 22,
    height: 22,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center'
  },
  previewMetaText: { flex: 1 },
  blockedBox: { gap: spacing.sm, alignItems: 'flex-start' },
  setupNotice: {
    gap: spacing.sm,
    padding: spacing.md,
    borderRadius: radius.md,
  },
  setupCopy: { gap: 2 }
});
