import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useAlarmStatus } from '../../src/hooks/useAlarmStatus';
import { SettingsRow } from '../../src/components/settings/SettingsRow';
import { AppText } from '../../src/components/ui/AppText';
import { Card } from '../../src/components/ui/Card';
import { ConfirmDialog } from '../../src/components/ui/ConfirmDialog';
import { DayNightToggle } from '../../src/components/ui/DayNightToggle';
import { Field } from '../../src/components/ui/Field';
import { Icon } from '../../src/components/ui/Icon';
import { Screen } from '../../src/components/ui/Screen';
import { SegmentedControl } from '../../src/components/ui/SegmentedControl';
import { SwitchControl } from '../../src/components/ui/Switch';
import { ThemeSwatchPicker } from '../../src/components/ui/ThemeSwatchPicker';
import { useHabitStore } from '../../src/store/useHabitStore';
import { usePrefsStore } from '../../src/store/usePrefsStore';
import { showToast } from '../../src/store/useToastStore';
import { useTheme } from '../../src/theme/ThemeProvider';
import { radius, spacing } from '../../src/theme/tokens';
import { withAlpha } from '../../src/utils/color';
import type { ThemePreference, ThemeStylePreference, Weekday } from '../../src/types';

const WEEK_OPTIONS = [
  { value: '1', label: 'Monday' },
  { value: '0', label: 'Sunday' }
];

export default function SettingsScreen() {
  const { colors } = useTheme();
  const prefs = usePrefsStore((state) => state.prefs);
  const update = usePrefsStore((state) => state.update);
  const resetAll = useHabitStore((state) => state.resetAll);
  const alarmStatus = useAlarmStatus();

  const [nameDraft, setNameDraft] = useState(prefs.displayName);
  const [confirmReset, setConfirmReset] = useState(false);

  const commitName = (): void => {
    const next = nameDraft.trim();
    if (next !== prefs.displayName) update({ displayName: next });
  };

  const clearEverything = (): void => {
    void resetAll();
    setConfirmReset(false);
    showToast('All data deleted', 'error');
  };

  return (
    <Screen backdrop="settings">
      <View style={styles.header}>
        <AppText variant="display">Settings</AppText>
      </View>

      <Card style={styles.card}>
        <AppText variant="heading">Personalize</AppText>
        <Field
          placeholder="How should we greet you?"
          value={nameDraft}
          onChangeText={setNameDraft}
          onBlur={commitName}
          onSubmitEditing={commitName}
          maxLength={40}
          returnKeyType="done"
        />
        <AppText variant="caption" tone="textMuted">
          Only used for the greeting on Today.
        </AppText>
      </Card>

      <Card style={styles.card}>
        <AppText variant="heading">Theme</AppText>
        <View style={styles.modeRow}>
          <View style={styles.modeCopy}>
            <AppText variant="bodyStrong">Daylight</AppText>
            <AppText variant="caption" tone="textMuted">
              {prefs.theme === 'dark' ? 'Moon is up — dark mode' : 'Sun is up — light mode'}
            </AppText>
          </View>
          <DayNightToggle
            dark={prefs.theme === 'dark'}
            accessibilityLabel="Dark mode"
            onToggle={(dark) => update({ theme: (dark ? 'dark' : 'light') as ThemePreference })}
          />
        </View>
        <AppText variant="caption" tone="textSecondary">
          Palette
        </AppText>
        <ThemeSwatchPicker
          value={prefs.themeStyle}
          onChange={(value) => update({ themeStyle: value as ThemeStylePreference })}
        />
      </Card>

      <Card style={styles.card}>
        <AppText variant="heading">Preferences</AppText>
        <AppText variant="caption" tone="textSecondary">
          Week starts on
        </AppText>
        <SegmentedControl
          options={WEEK_OPTIONS}
          value={String(prefs.weekStartsOn)}
          onChange={(value) => update({ weekStartsOn: Number(value) as Weekday })}
        />
      </Card>

      <Card style={styles.card}>
        <AppText variant="heading">Alarm access</AppText>
        <SettingsRow
          icon="alarm-outline"
          label="Notifications"
          description={
            alarmStatus.granted
              ? 'Allowed — Habitly can send scheduled alarm notifications'
              : 'Blocked — turn on to allow alarm notifications'
          }
          right={
            <SwitchControl
              accessibilityLabel="Notification permission"
              value={alarmStatus.granted}
              onValueChange={(enabled) => {
                if (enabled) {
                  if (alarmStatus.canAskAgain) void alarmStatus.request();
                  else void alarmStatus.openSettings('notifications');
                } else {
                  void alarmStatus.openSettings('notifications');
                }
              }}
            />
          }
        />
        {alarmStatus.setup
          .filter((item) => item.id !== 'notifications')
          .map((item) => (
            <SettingsRow
              key={item.id}
              icon="timer-outline"
              label={item.title}
              description={item.description}
              onPress={() => void alarmStatus.openSettings(item.id)}
            />
          ))}
        {alarmStatus.supported && !alarmStatus.loading && alarmStatus.setup.length === 0 ? (
          <AppText variant="caption" tone="success">
            Alarms are set up to ring even when Habitly is closed.
          </AppText>
        ) : null}
      </Card>

      <Card style={styles.card}>
        <View style={styles.dangerRow}>
          <View style={styles.modeCopy}>
            <AppText variant="heading">On-device data</AppText>
            <AppText variant="caption" tone="textMuted">
              Removes all habits and history
            </AppText>
          </View>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Delete everything"
            onPress={() => setConfirmReset(true)}
            style={({ pressed }) => [
              styles.deletePill,
              {
                backgroundColor: withAlpha(colors.error, 0.1),
                borderColor: withAlpha(colors.error, 0.24),
                opacity: pressed ? 0.72 : 1
              }
            ]}
          >
            <Icon name="trash-outline" size={14} color={colors.error} />
            <AppText variant="caption" style={[styles.deleteText, { color: colors.error }]}>
              Delete all
            </AppText>
          </Pressable>
        </View>
      </Card>

      <AppText variant="caption" tone="textMuted" style={styles.footer}>
        Habitly 1.0.0 · works offline, no account needed
      </AppText>

      <ConfirmDialog
        visible={confirmReset}
        title="Delete everything?"
        message="This removes every habit and completion from this device. It cannot be undone."
        confirmLabel="Delete all"
        destructive
        onConfirm={clearEverything}
        onCancel={() => setConfirmReset(false)}
      />

    </Screen>
  );
}

const styles = StyleSheet.create({
  header: { gap: 4 },
  card: { gap: spacing.md },
  modeRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  modeCopy: { flex: 1, gap: 2 },
  footer: { textAlign: 'center' },
  dangerRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  deletePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: spacing.md,
    paddingVertical: 8,
    borderRadius: radius.pill,
    borderWidth: 1
  },
  deleteText: { fontSize: 12.5, letterSpacing: 0.1 }
});
