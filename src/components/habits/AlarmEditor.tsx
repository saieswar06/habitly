import { useState } from 'react';
import { Modal, Pressable, StyleSheet, View } from 'react-native';
import { useAlarmStatus } from '../../hooks/useAlarmStatus';
import { alarmsSupported } from '../../services/alarms';
import { usePrefsStore } from '../../store/usePrefsStore';
import { showToast } from '../../store/useToastStore';
import { useTheme } from '../../theme/ThemeProvider';
import { radius, spacing } from '../../theme/tokens';
import { withAlpha } from '../../utils/color';
import type { Alarm, Frequency, HabitIcon, Weekday } from '../../types';
import { DEFAULT_ALARM_SOUND } from '../../types';
import {
  DEFAULT_ALARM_TIME,
  alarmDaysLabel,
  alarmRepeatLabel,
  defaultAlarmDays,
  formatAlarmTime,
  nextAlarmCountdownLabel
} from '../../utils/alarm';
import { alarmSoundDisplayName } from '../../utils/alarmSounds';
import { AppText } from '../ui/AppText';
import { Button } from '../ui/Button';
import { Chip } from '../ui/Chip';
import { Icon } from '../ui/Icon';
import { NeumorphicSurface } from '../ui/NeumorphicSurface';
import { SwitchControl } from '../ui/Switch';
import { AlarmClockPicker } from './AlarmClockPicker';
import { AlarmSoundPicker } from './AlarmSoundPicker';
import { WeekdayPicker } from './WeekdayPicker';

interface DayPreset {
  label: string;
  days: Weekday[];
}

const REPEAT_PRESETS: { label: string; minutes: number | null }[] = [
  { label: 'Once', minutes: null }
];

const DAY_PRESETS: DayPreset[] = [
  { label: 'Every day', days: [0, 1, 2, 3, 4, 5, 6] },
  { label: 'Weekdays', days: [1, 2, 3, 4, 5] },
  { label: 'Weekends', days: [0, 6] }
];

export interface AlarmEditorProps {
  value: Alarm | null;
  onChange: (alarm: Alarm | null) => void;
  frequency: Frequency;
  habitIcon?: HabitIcon;
  habitColor?: string;
}

export function AlarmEditor({
  value,
  onChange,
  frequency,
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

  const [timePickerOpen, setTimePickerOpen] = useState(false);
  const [daysOpen, setDaysOpen] = useState(false);
  const [soundPickerOpen, setSoundPickerOpen] = useState(false);
  const [customRepeatOpen, setCustomRepeatOpen] = useState(false);
  const [customUnit, setCustomUnit] = useState<'min' | 'hr'>('hr');
  const [customAmount, setCustomAmount] = useState(2);

  const activeSound = value?.sound ?? DEFAULT_ALARM_SOUND;
  const activeCustomSound = value?.customSound ?? null;
  const soundName = alarmSoundDisplayName(activeSound, activeCustomSound);
  const repeatLabel = value ? alarmRepeatLabel(value.repeatIntervalMinutes) : null;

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
    setTimePickerOpen(true);
  };

  const disable = (): void => {
    onChange(null);
    setTimePickerOpen(false);
    setDaysOpen(false);
    setSoundPickerOpen(false);
    setCustomRepeatOpen(false);
  };

  const openCustomRepeat = (): void => {
    const current = value?.repeatIntervalMinutes ?? null;
    if (current && current % 60 === 0) {
      setCustomUnit('hr');
      setCustomAmount(Math.max(1, Math.min(12, current / 60)));
    } else if (current) {
      setCustomUnit('min');
      setCustomAmount(Math.max(5, Math.min(720, current)));
    } else {
      setCustomUnit('hr');
      setCustomAmount(2);
    }
    setCustomRepeatOpen(true);
  };

  const changeCustomUnit = (nextUnit: 'min' | 'hr'): void => {
    if (nextUnit === customUnit) return;
    setCustomUnit(nextUnit);
    if (nextUnit === 'hr') {
      setCustomAmount(Math.max(1, Math.min(12, Math.round(customAmount / 60) || 1)));
    } else {
      setCustomAmount(Math.max(5, Math.min(720, customAmount * 60)));
    }
  };

  const stepCustomAmount = (direction: 1 | -1): void => {
    if (customUnit === 'hr') {
      setCustomAmount((prev) => Math.max(1, Math.min(12, prev + direction)));
    } else {
      setCustomAmount((prev) => Math.max(5, Math.min(720, prev + direction * 5)));
    }
  };

  const saveCustomRepeat = (): void => {
    const minutes = customUnit === 'hr' ? customAmount * 60 : customAmount;
    const clamped = Math.max(5, Math.min(720, Math.round(minutes)));
    patch({ repeatIntervalMinutes: clamped });
    setCustomRepeatOpen(false);
    const label = alarmRepeatLabel(clamped) ?? `Every ${clamped} minutes`;
    showToast(`Repeat set: ${label}`, 'info');
  };

  const patch = (changes: Partial<Alarm>): void => {
    if (!value) return;
    onChange({
      ...value,
      times: [value.times[0] ?? DEFAULT_ALARM_TIME],
      ...changes
    });
  };

  const accent = habitColor ?? colors.primary;
  const accentIcon: HabitIcon = habitIcon;
  const formattedTime = formatAlarmTime(value?.times[0] ?? DEFAULT_ALARM_TIME);
  const [timeMain, timePeriod] = formattedTime.split(' ');
  const countdown = value ? nextAlarmCountdownLabel(value) : null;
  const currentRepeat = value?.repeatIntervalMinutes ?? null;
  const isCustomRepeat = currentRepeat !== null;
  const customChipLabel = isCustomRepeat
    ? currentRepeat % 60 === 0
      ? `Custom · ${currentRepeat / 60}h`
      : `Custom · ${currentRepeat}m`
    : 'Custom';

  return (
    <View style={styles.wrapper}>
      <View style={styles.header}>
        <View style={styles.headerTitleGroup}>
          <AppText variant="heading">Alarm</AppText>
          {!value ? (
            <AppText variant="caption" tone="textMuted">
              Get a wake-up reminder at a fixed time
            </AppText>
          ) : null}
        </View>
        <SwitchControl
          value={value !== null}
          disabled={!supported}
          onValueChange={(next) => {
            if (next) void enable();
            else disable();
          }}
        />
      </View>

      {value ? (
        <>
          <NeumorphicSurface
            variant="recessed"
            radiusSize={radius.lg}
            style={styles.panel}
            accessibilityLabel="Alarm settings"
          >
            {/* Hero Time Row */}
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Alarm time ${formattedTime}. Tap to change.`}
              onPress={() => setTimePickerOpen(true)}
              style={({ pressed }) => [styles.heroRow, pressed && { opacity: 0.78 }]}
            >
              <View style={[styles.heroIconWrap, { backgroundColor: withAlpha(accent, 0.14) }]}>
                <Icon name={accentIcon} size={20} color={accent} />
              </View>
              <View style={styles.heroCopy}>
                <View style={styles.heroTimeLine}>
                  <AppText variant="display" style={[styles.heroTime, { color: colors.textPrimary }]}>
                    {timeMain}
                  </AppText>
                  {timePeriod ? (
                    <AppText variant="label" style={[styles.heroPeriod, { color: accent }]}>
                      {timePeriod}
                    </AppText>
                  ) : null}
                </View>
                <AppText variant="caption" style={{ color: countdown ? accent : colors.textMuted }} numberOfLines={1}>
                  {countdown ?? 'Tap to choose time'}
                </AppText>
              </View>
              <View style={[styles.editBadge, { backgroundColor: withAlpha(accent, 0.12) }]}>
                <AppText variant="caption" style={[styles.editBadgeText, { color: accent }]}>
                  Edit
                </AppText>
              </View>
            </Pressable>

            <View style={[styles.divider, { backgroundColor: colors.border }]} />

            {/* Days Row */}
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Alarm days: ${alarmDaysLabel(value.days)}`}
              onPress={() => setDaysOpen((open) => !open)}
              style={({ pressed }) => [styles.settingRow, pressed && { opacity: 0.72 }]}
            >
              <View style={[styles.rowIcon, { backgroundColor: withAlpha(colors.primary, 0.12) }]}>
                <Icon name="calendar-outline" size={16} color={colors.primary} />
              </View>
              <View style={styles.rowCopy}>
                <AppText variant="bodyStrong" style={styles.rowTitle}>
                  Days
                </AppText>
                <AppText variant="caption" tone="textMuted" numberOfLines={1}>
                  {alarmDaysLabel(value.days)}
                </AppText>
              </View>
              <Icon
                name={daysOpen ? 'chevron-up' : 'chevron-down'}
                size={16}
                color={colors.textMuted}
              />
            </Pressable>

            {daysOpen ? (
              <View style={styles.daysBody}>
                <View style={styles.presetRow}>
                  {DAY_PRESETS.map((preset) => (
                    <Chip
                      key={preset.label}
                      label={preset.label}
                      selected={alarmDaysLabel(value.days) === preset.label}
                      color={accent}
                      onPress={() => patch({ days: [...preset.days].sort((a, b) => a - b) })}
                    />
                  ))}
                </View>
                <WeekdayPicker
                  value={value.days}
                  onChange={(days) => {
                    if (days.length > 0) patch({ days: [...days].sort((a, b) => a - b) });
                  }}
                />
              </View>
            ) : null}

            <View style={[styles.divider, { backgroundColor: colors.border }]} />

            {/* Repeat Row (always visible chips — zero extra taps) */}
            <View style={styles.repeatBlock}>
              <View style={styles.settingRowStatic}>
                <View style={[styles.rowIcon, { backgroundColor: withAlpha(colors.primary, 0.12) }]}>
                  <Icon name="repeat-outline" size={16} color={colors.primary} />
                </View>
                <View style={styles.rowCopy}>
                  <AppText variant="bodyStrong" style={styles.rowTitle}>
                    Repeat
                  </AppText>
                  <AppText variant="caption" tone="textMuted">
                    {currentRepeat
                      ? `${repeatLabel ?? `Every ${currentRepeat} minutes`} until midnight`
                      : 'Rings once at the set time'}
                  </AppText>
                </View>
              </View>
              <View style={styles.repeatChips}>
                {REPEAT_PRESETS.map((preset) => (
                  <Chip
                    key={preset.label}
                    label={preset.label}
                    selected={
                      preset.minutes === null
                        ? currentRepeat === null
                        : currentRepeat === preset.minutes
                    }
                    color={accent}
                    onPress={() => patch({ repeatIntervalMinutes: preset.minutes })}
                  />
                ))}
                <Chip
                  label={customChipLabel}
                  icon="options-outline"
                  selected={isCustomRepeat}
                  color={accent}
                  onPress={openCustomRepeat}
                />
              </View>
            </View>

            <View style={[styles.divider, { backgroundColor: colors.border }]} />

            {/* Sound Row */}
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Alarm sound: ${soundName}. Tap to change.`}
              onPress={() => setSoundPickerOpen(true)}
              style={({ pressed }) => [styles.settingRow, pressed && { opacity: 0.72 }]}
            >
              <View style={[styles.rowIcon, { backgroundColor: withAlpha(colors.primary, 0.12) }]}>
                <Icon name="musical-notes-outline" size={16} color={colors.primary} />
              </View>
              <View style={styles.rowCopy}>
                <AppText variant="bodyStrong" style={styles.rowTitle}>
                  Sound
                </AppText>
                <AppText variant="caption" tone="textMuted" numberOfLines={1}>
                  {soundName}
                </AppText>
              </View>
              <Icon name="chevron-forward" size={16} color={colors.textMuted} />
            </Pressable>
          </NeumorphicSurface>

          {/* Time Picker Modal */}
          <Modal
            visible={timePickerOpen}
            transparent
            animationType="fade"
            onRequestClose={() => setTimePickerOpen(false)}
          >
            <Pressable
              style={[styles.modalBackdrop, { backgroundColor: colors.overlay }]}
              onPress={() => setTimePickerOpen(false)}
            >
              <Pressable style={styles.modalWrap} onPress={(event) => event.stopPropagation()}>
                <NeumorphicSurface variant="floating" radiusSize={radius.xl} style={styles.modalSheet}>
                  <View style={styles.modalContent}>
                    <AppText variant="title">Set alarm time</AppText>
                    <AlarmClockPicker
                      time={value.times[0] ?? DEFAULT_ALARM_TIME}
                      onChange={(time) => patch({ times: [time] })}
                    />
                    <Button
                      label="Done"
                      variant="primary"
                      fullWidth
                      onPress={() => setTimePickerOpen(false)}
                    />
                  </View>
                </NeumorphicSurface>
              </Pressable>
            </Pressable>
          </Modal>

          {/* Sound Picker Modal */}
          <Modal
            visible={soundPickerOpen}
            transparent
            animationType="fade"
            onRequestClose={() => setSoundPickerOpen(false)}
          >
            <Pressable
              style={[styles.modalBackdrop, { backgroundColor: colors.overlay }]}
              onPress={() => setSoundPickerOpen(false)}
            >
              <Pressable style={styles.modalWrap} onPress={(event) => event.stopPropagation()}>
                <NeumorphicSurface variant="floating" radiusSize={radius.xl} style={styles.modalSheet}>
                  <View style={styles.modalContent}>
                    <AlarmSoundPicker
                      sound={activeSound}
                      customSound={activeCustomSound}
                      onChangeSound={(sound) => patch({ sound })}
                      onChangeCustomSound={(customSound) => patch({ customSound })}
                      title="Alarm sound"
                    />
                    <Button
                      label="Done"
                      variant="primary"
                      fullWidth
                      onPress={() => setSoundPickerOpen(false)}
                    />
                  </View>
                </NeumorphicSurface>
              </Pressable>
            </Pressable>
          </Modal>

          {/* Custom Repeat Modal */}
          <Modal
            visible={customRepeatOpen}
            transparent
            animationType="fade"
            onRequestClose={() => setCustomRepeatOpen(false)}
          >
            <Pressable
              style={[styles.modalBackdrop, { backgroundColor: colors.overlay }]}
              onPress={() => setCustomRepeatOpen(false)}
            >
              <Pressable style={styles.modalWrap} onPress={(event) => event.stopPropagation()}>
                <NeumorphicSurface variant="floating" radiusSize={radius.xl} style={styles.modalSheet}>
                  <View style={styles.modalContent}>
                    <View style={styles.customHeader}>
                      <AppText variant="title">Custom repeat</AppText>
                      <AppText variant="caption" tone="textMuted">
                        Repeats until midnight (5 min – 12 hr)
                      </AppText>
                    </View>

                    <View style={styles.unitRow}>
                      <Chip
                        label="Minutes"
                        selected={customUnit === 'min'}
                        color={accent}
                        onPress={() => changeCustomUnit('min')}
                      />
                      <Chip
                        label="Hours"
                        selected={customUnit === 'hr'}
                        color={accent}
                        onPress={() => changeCustomUnit('hr')}
                      />
                    </View>

                    <NeumorphicSurface variant="recessed" radiusSize={radius.lg} style={styles.stepperRow}>
                      <Pressable
                        accessibilityRole="button"
                        accessibilityLabel="Decrease repeat interval"
                        onPress={() => stepCustomAmount(-1)}
                        style={({ pressed }) => [
                          styles.stepBtn,
                          { backgroundColor: colors.card, opacity: pressed ? 0.72 : 1 }
                        ]}
                      >
                        <Icon name="remove" size={20} color={colors.textPrimary} />
                      </Pressable>
                      <View style={styles.stepValue}>
                        <AppText variant="display" style={styles.stepNumber}>
                          {customAmount}
                        </AppText>
                        <AppText variant="caption" tone="textMuted">
                          {customUnit === 'hr'
                            ? customAmount === 1
                              ? 'hour'
                              : 'hours'
                            : 'minutes'}
                        </AppText>
                      </View>
                      <Pressable
                        accessibilityRole="button"
                        accessibilityLabel="Increase repeat interval"
                        onPress={() => stepCustomAmount(1)}
                        style={({ pressed }) => [
                          styles.stepBtn,
                          { backgroundColor: colors.card, opacity: pressed ? 0.72 : 1 }
                        ]}
                      >
                        <Icon name="add" size={20} color={colors.textPrimary} />
                      </Pressable>
                    </NeumorphicSurface>

                    <View style={styles.modalActions}>
                      <View style={styles.modalAction}>
                        <Button
                          label="Cancel"
                          variant="secondary"
                          fullWidth
                          onPress={() => setCustomRepeatOpen(false)}
                        />
                      </View>
                      <View style={styles.modalAction}>
                        <Button
                          label="Save"
                          variant="primary"
                          fullWidth
                          onPress={saveCustomRepeat}
                        />
                      </View>
                    </View>
                  </View>
                </NeumorphicSurface>
              </Pressable>
            </Pressable>
          </Modal>

          {blocked ? (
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
                <NeumorphicSurface
                  key={item.id}
                  variant="recessed"
                  radiusSize={radius.md}
                  style={styles.setupNotice}
                >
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
                </NeumorphicSurface>
              ))
            : null}
        </>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: { gap: spacing.md },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.md },
  headerTitleGroup: { flex: 1, gap: 2 },
  panel: { paddingHorizontal: spacing.md, paddingVertical: spacing.xs },
  heroRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.md
  },
  heroIconWrap: {
    width: 44,
    height: 44,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center'
  },
  heroCopy: { flex: 1, gap: 2 },
  heroTimeLine: { flexDirection: 'row', alignItems: 'baseline', gap: 5 },
  heroTime: { fontSize: 30, lineHeight: 34, fontVariant: ['tabular-nums'] },
  heroPeriod: { fontSize: 13, letterSpacing: 0.4 },
  editBadge: {
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: 6,
    borderRadius: radius.pill
  },
  editBadgeText: { fontSize: 12 },
  divider: { height: StyleSheet.hairlineWidth, opacity: 0.85 },
  settingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.md
  },
  settingRowStatic: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md
  },
  rowIcon: {
    width: 32,
    height: 32,
    borderRadius: radius.sm + 2,
    alignItems: 'center',
    justifyContent: 'center'
  },
  rowCopy: { flex: 1, gap: 1 },
  rowTitle: { fontSize: 14 },
  daysBody: {
    paddingBottom: spacing.md,
    paddingLeft: 44,
    gap: spacing.sm
  },
  presetRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  repeatBlock: {
    paddingVertical: spacing.md,
    gap: spacing.sm
  },
  repeatChips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
    paddingLeft: 44
  },
  blockedBox: { gap: spacing.sm, alignItems: 'flex-start' },
  setupNotice: {
    gap: spacing.sm,
    padding: spacing.md
  },
  setupCopy: { gap: 2 },
  modalBackdrop: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.xl
  },
  modalWrap: { width: '100%', maxWidth: 420 },
  modalSheet: { width: '100%', borderRadius: radius.xl },
  modalContent: { gap: spacing.md, padding: spacing.xl },
  customHeader: { gap: 2 },
  unitRow: { flexDirection: 'row', gap: spacing.sm },
  stepperRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: spacing.md
  },
  stepBtn: {
    width: 44,
    height: 44,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center'
  },
  stepValue: { alignItems: 'center', gap: 1 },
  stepNumber: { fontSize: 32, lineHeight: 36, fontVariant: ['tabular-nums'] },
  modalActions: { flexDirection: 'row', gap: spacing.sm },
  modalAction: { flex: 1 }
});
