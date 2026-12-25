import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useRef } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import { AppText } from '../../src/components/ui/AppText';
import { Button } from '../../src/components/ui/Button';
import { Card } from '../../src/components/ui/Card';
import { Icon } from '../../src/components/ui/Icon';
import { Screen } from '../../src/components/ui/Screen';
import { useHabit } from '../../src/hooks/useHabits';
import { useTodayKey } from '../../src/hooks/useTodayKey';
import { dismissNativeAlarm, snoozeNativeAlarm } from '../../src/services/nativeAlarms';
import { useHabitStore } from '../../src/store/useHabitStore';
import { useTheme } from '../../src/theme/ThemeProvider';
import { completionId } from '../../src/types';
import { formatAlarmTime } from '../../src/utils/alarm';

export default function RingingAlarmScreen() {
  const { id, alarmId, complete } = useLocalSearchParams<{
    id: string;
    alarmId?: string;
    complete?: string;
  }>();
  const router = useRouter();
  const today = useTodayKey();
  const habit = useHabit(id);
  const { colors } = useTheme();
  const completions = useHabitStore((state) => state.completions);
  const toggleCompletion = useHabitStore((state) => state.toggleCompletion);
  const handledCompletion = useRef(false);
  const doneToday = completions.some((entry) => entry.id === completionId(id, today));
  const ringingTime = alarmId?.match(/:(\d{2})(\d{2})$/);
  const time = ringingTime ? `${ringingTime[1]}:${ringingTime[2]}` : habit?.alarm?.times[0];

  useEffect(() => {
    if (complete !== '1' || handledCompletion.current || !habit) return;
    handledCompletion.current = true;
    if (!doneToday) toggleCompletion(habit.id, today);
    if (alarmId) dismissNativeAlarm(alarmId);
    router.replace('/');
  }, [alarmId, complete, doneToday, habit, router, today, toggleCompletion]);

  if (!habit) {
    return (
      <Screen>
        <Card>
          <AppText variant="heading">Habit alarm</AppText>
          <AppText variant="body" tone="textSecondary">
            This habit is no longer available.
          </AppText>
          <Button label="Open Habitly" onPress={() => router.replace('/')} fullWidth />
        </Card>
      </Screen>
    );
  }

  const dismiss = (): void => {
    if (alarmId) dismissNativeAlarm(alarmId);
    router.replace('/');
  };

  const snooze = (): void => {
    if (alarmId) snoozeNativeAlarm(alarmId, 10);
    router.replace('/');
  };

  const markDone = (): void => {
    if (!doneToday) toggleCompletion(habit.id, today);
    dismiss();
  };

  return (
    <Screen bottomInset={24}>
      <View style={styles.content}>
        <View style={[styles.iconWrap, { backgroundColor: `${colors.primary}22` }]}>
          <Icon name={habit.icon} size={34} color={colors.primary} />
        </View>
        <AppText variant="caption" tone="textSecondary">
          HABITLY ALARM
        </AppText>
        <AppText variant="display" style={styles.time}>
          {time ? formatAlarmTime(time) : 'Alarm'}
        </AppText>
        <AppText variant="title" style={styles.title}>
          {habit.name}
        </AppText>
        {habit.notes ? (
          <AppText variant="body" tone="textSecondary" style={styles.notes}>
            {habit.notes}
          </AppText>
        ) : null}
        <Card style={styles.actions}>
          {Platform.OS === 'android' ? (
            <Button label="Snooze 10 minutes" variant="secondary" onPress={snooze} fullWidth />
          ) : null}
          <Button
            label={doneToday ? 'Done for today' : 'Mark habit done'}
            icon="checkmark-circle"
            onPress={markDone}
            fullWidth
          />
          {Platform.OS === 'android' ? (
            <Button label="Dismiss" variant="ghost" onPress={dismiss} fullWidth />
          ) : (
            <AppText variant="caption" tone="textMuted" style={styles.systemHint}>
              Use the system alarm controls to stop or snooze this alarm.
            </AppText>
          )}
        </Card>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 16 },
  iconWrap: { width: 72, height: 72, borderRadius: 24, alignItems: 'center', justifyContent: 'center' },
  time: { fontVariant: ['tabular-nums'] },
  title: { textAlign: 'center' },
  notes: { textAlign: 'center' },
  actions: { width: '100%', gap: 12, marginTop: 16 },
  systemHint: { textAlign: 'center' }
});
