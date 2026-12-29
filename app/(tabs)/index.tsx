import { useRouter } from 'expo-router';
import { useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import { HabitRow } from '../../src/components/habits/HabitRow';
import { TodayProgress } from '../../src/components/dashboard/TodayProgress';
import { AppText } from '../../src/components/ui/AppText';
import { Card } from '../../src/components/ui/Card';
import { EmptyState } from '../../src/components/ui/EmptyState';
import { Screen } from '../../src/components/ui/Screen';
import { SectionHeader } from '../../src/components/ui/SectionHeader';
import { useCompletionIndex } from '../../src/hooks/useCompletionIndex';
import { useActiveHabits } from '../../src/hooks/useHabits';
import { useTodayKey } from '../../src/hooks/useTodayKey';
import { useHabitStore } from '../../src/store/useHabitStore';
import { usePrefsStore } from '../../src/store/usePrefsStore';
import { spacing } from '../../src/theme/tokens';
import { formatLongDate, greetingForHour } from '../../src/utils/date';
import { isScheduledOn } from '../../src/utils/frequency';
import { coachFor, nextHabit, streakAtRisk } from '../../src/utils/motivation';
import { currentStreak } from '../../src/utils/streaks';

export default function TodayScreen() {
  const router = useRouter();
  const today = useTodayKey();
  const habits = useActiveHabits();
  const { byDate, byHabit } = useCompletionIndex();
  const displayName = usePrefsStore((state) => state.prefs.displayName);
  const weekStartsOn = usePrefsStore((state) => state.prefs.weekStartsOn);
  const toggleCompletion = useHabitStore((state) => state.toggleCompletion);

  const scheduled = useMemo(() => habits.filter((habit) => isScheduledOn(habit, today)), [habits, today]);
  const doneToday = useMemo(() => byDate.get(today) ?? new Set<string>(), [byDate, today]);
  const completedCount = scheduled.filter((habit) => doneToday.has(habit.id)).length;

  const streakByHabit = useMemo(() => {
    const map = new Map<string, number>();
    for (const habit of habits) {
      map.set(habit.id, currentStreak(habit, byHabit.get(habit.id) ?? new Set<string>(), today, weekStartsOn));
    }
    return map;
  }, [habits, byHabit, today, weekStartsOn]);

  const topStreak = useMemo(
    () => scheduled.reduce((best, habit) => Math.max(best, streakByHabit.get(habit.id) ?? 0), 0),
    [scheduled, streakByHabit]
  );

  const next = useMemo(() => nextHabit(scheduled, doneToday), [scheduled, doneToday]);
  const atRisk = useMemo(() => streakAtRisk(scheduled, doneToday, streakByHabit), [scheduled, doneToday, streakByHabit]);

  const coach = coachFor({
    completed: completedCount,
    expected: scheduled.length,
    streak: topStreak,
    hour: new Date().getHours(),
    nextName: next?.name ?? null,
    atRisk
  });

  const pips = scheduled.map((habit) => ({ id: habit.id, color: habit.color, completed: doneToday.has(habit.id) }));

  const onToggle = (habitId: string): void => {
    toggleCompletion(habitId, today);
  };

  const greeting = greetingForHour(new Date().getHours());

  return (
    <Screen backdrop="today">
      <View style={styles.header}>
        <AppText variant="caption" tone="textMuted" style={styles.dateLabel}>
          {formatLongDate(today).toUpperCase()}
        </AppText>
        <AppText variant="display">
          {greeting}
          {displayName ? `, ${displayName}` : ''}
        </AppText>
      </View>

      <Card>
        <TodayProgress
          completed={completedCount}
          expected={scheduled.length}
          coach={coach}
          pips={pips}
          nextName={next?.name ?? null}
          onCompleteNext={next ? () => onToggle(next.id) : undefined}
          onViewTrends={() => router.push('/analytics')}
        />
      </Card>

      <View style={styles.section}>
        <SectionHeader
          title="Today's habits"
          meta={`${completedCount}/${scheduled.length}`}
          actionLabel={scheduled.length > 0 ? '+ New habit' : undefined}
          onAction={() => router.push('/habit/new')}
        />
        {scheduled.length === 0 ? (
          habits.length === 0 ? (
            <Card>
              <EmptyState
                emoji="🚀"
                title="Nothing tracked yet"
                description="Create your first habit and it will show up here every day it is scheduled."
                actionLabel="Create a habit"
                onAction={() => router.push('/habit/new')}
              />
            </Card>
          ) : (
            <Card>
              <EmptyState
                icon="moon"
                title="No habits scheduled"
                description="Your habits are resting today. Add another habit or enjoy the pause."
                actionLabel="Add a habit"
                onAction={() => router.push('/habit/new')}
              />
            </Card>
          )
        ) : (
          <View style={styles.list}>
            {scheduled.map((habit) => (
              <HabitRow
                key={habit.id}
                habit={habit}
                completed={doneToday.has(habit.id)}
                streak={streakByHabit.get(habit.id) ?? 0}
                onToggle={() => onToggle(habit.id)}
                onPress={() => router.push(`/habit/${habit.id}`)}
              />
            ))}
          </View>
        )}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: { gap: 4 },
  dateLabel: { letterSpacing: 0.8 },
  section: { gap: spacing.md },
  list: { gap: spacing.sm + 2 }
});
