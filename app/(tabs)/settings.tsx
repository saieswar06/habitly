import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useAlarmStatus } from '../../src/hooks/useAlarmStatus';
import { SettingsRow } from '../../src/components/settings/SettingsRow';
import { AppText } from '../../src/components/ui/AppText';
import { Card } from '../../src/components/ui/Card';
import { ConfirmDialog } from '../../src/components/ui/ConfirmDialog';
import { Field } from '../../src/components/ui/Field';
import { Screen } from '../../src/components/ui/Screen';
import { SegmentedControl } from '../../src/components/ui/SegmentedControl';
import { useHabitStore } from '../../src/store/useHabitStore';
import { usePrefsStore } from '../../src/store/usePrefsStore';
import { spacing } from '../../src/theme/tokens';
import type { ThemePreference, Weekday } from '../../src/types';

const THEME_OPTIONS = [
  { value: 'dark', label: 'Dark' },
  { value: 'light', label: 'Light' },
  { value: 'system', label: 'System' }
];

const WEEK_OPTIONS = [
  { value: '1', label: 'Monday' },
  { value: '0', label: 'Sunday' }
];

export default function SettingsScreen() {
  const prefs = usePrefsStore((state) => state.prefs);
  const update = usePrefsStore((state) => state.update);
  const habits = useHabitStore((state) => state.habits);
  const completions = useHabitStore((state) => state.completions);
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
  };

  return (
    <Screen>
      <View style={styles.header}>
        <AppText variant="display">Settings</AppText>
        <AppText variant="caption" tone="textMuted">
          {habits.length} habits · {completions.length} entries stored on this device
        </AppText>
      </View>

      <Card style={styles.card}>
        <AppText variant="heading">Your name</AppText>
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
        <AppText variant="heading">Appearance</AppText>
        <SegmentedControl
          options={THEME_OPTIONS}
          value={prefs.theme}
          onChange={(value) => update({ theme: value as ThemePreference })}
        />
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
        <AppText variant="heading">Alarms</AppText>
        <SettingsRow
          icon="alarm-outline"
          label="Notifications"
          description={
            alarmStatus.granted
              ? 'Allowed — Habitly can send scheduled alarm notifications'
              : 'Blocked — tap to allow alarm notifications'
          }
          onPress={() => {
            if (!alarmStatus.granted && alarmStatus.canAskAgain) void alarmStatus.request();
            else void alarmStatus.openSettings('notifications');
          }}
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
        <AppText variant="heading">Data</AppText>
        <SettingsRow
          icon="trash-outline"
          label="Delete everything"
          description="Removes all habits and history"
          destructive
          onPress={() => setConfirmReset(true)}
        />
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
  footer: { textAlign: 'center' }
});
