import { useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { MonthGrid } from '../../src/components/calendar/MonthGrid';
import { CalendarLegend } from '../../src/components/calendar/CalendarLegend';
import { HabitRow } from '../../src/components/habits/HabitRow';
import { AppText } from '../../src/components/ui/AppText';
import { Button } from '../../src/components/ui/Button';
import { Card } from '../../src/components/ui/Card';
import { EmptyState } from '../../src/components/ui/EmptyState';
import { IconButton } from '../../src/components/ui/IconButton';
import { Screen } from '../../src/components/ui/Screen';
import { SectionHeader } from '../../src/components/ui/SectionHeader';
import { useCompletionIndex } from '../../src/hooks/useCompletionIndex';
import { useActiveHabits } from '../../src/hooks/useHabits';
import { useTodayKey } from '../../src/hooks/useTodayKey';
import { useHabitStore } from '../../src/store/useHabitStore';
import { usePrefsStore } from '../../src/store/usePrefsStore';
import { spacing } from '../../src/theme/tokens';
import { formatMonthYear, monthMatrix, relativeDayLabel, shiftMonth } from '../../src/utils/date';
import { isScheduledOn } from '../../src/utils/frequency';
import { dailyStats, percent } from '../../src/utils/stats';

export default function CalendarScreen() {
  const router = useRouter();
  const today = useTodayKey();
  const habits = useActiveHabits();
  const { byDate } = useCompletionIndex();
  const weekStartsOn = usePrefsStore((state) => state.prefs.weekStartsOn);
  const toggleCompletion = useHabitStore((state) => state.toggleCompletion);

  const [cursor, setCursor] = useState(() => {
    const now = new Date();
    return { year: now.getFullYear(), month: now.getMonth() };
  });
  const [selected, setSelected] = useState(today);

  const cells = useMemo(() => monthMatrix(cursor.year, cursor.month, weekStartsOn), [cursor, weekStartsOn]);
  const stats = useMemo(
    () => dailyStats(habits, byDate, cells.map((cell) => cell.key)),
    [habits, byDate, cells]
  );
  const dayByKey = useMemo(
    () => new Map(stats.map((day) => [day.dateKey, { expected: day.expected, completed: day.completed }])),
    [stats]
  );

  const monthDays = stats.filter((day) => {
    const inMonth = cells.find((cell) => cell.key === day.dateKey)?.inMonth;
    return inMonth && day.expected > 0;
  });
  const perfectDays = monthDays.filter((day) => day.completed >= day.expected).length;
  const monthRate = monthDays.length === 0 ? 0 : monthDays.reduce((total, day) => total + day.ratio, 0) / monthDays.length;

  const dayHabits = useMemo(
    () => habits.filter((habit) => isScheduledOn(habit, selected)),
    [habits, selected]
  );
  const doneOnDay = byDate.get(selected) ?? new Set<string>();
  const canToggle = selected <= today;

  const onToggle = (habitId: string): void => {
    if (!canToggle) return;
    toggleCompletion(habitId, selected);
  };

  return (
    <Screen backdrop="calendar">
      <View style={styles.header}>
        <AppText variant="display">Calendar</AppText>
        <AppText variant="caption" tone="textMuted">
          {perfectDays} perfect {perfectDays === 1 ? 'day' : 'days'} this month · {percent(monthRate)}% average
        </AppText>
      </View>

      <Card style={styles.card}>
        <View style={styles.monthBar}>
          <IconButton
            icon="chevron-back"
            label="Previous month"
            size={38}
            onPress={() => {
              setCursor((current) => shiftMonth(current.year, current.month, -1));
            }}
          />
          <View style={styles.monthCenter}>
            <AppText variant="heading">{formatMonthYear(cursor.year, cursor.month)}</AppText>
          </View>
          <IconButton
            icon="chevron-forward"
            label="Next month"
            size={38}
            onPress={() => {
              setCursor((current) => shiftMonth(current.year, current.month, 1));
            }}
          />
        </View>

        <MonthGrid
          year={cursor.year}
          month={cursor.month}
          weekStartsOn={weekStartsOn}
          selectedKey={selected}
          today={today}
          dayFor={(key) => dayByKey.get(key) ?? { expected: 0, completed: 0 }}
          onSelect={setSelected}
        />

        <View style={styles.footerRow}>
          <CalendarLegend />
          <Button
            label="Today"
            variant="secondary"
            icon="locate-outline"
            compact
            onPress={() => {
              const now = new Date();
              setCursor({ year: now.getFullYear(), month: now.getMonth() });
              setSelected(today);
            }}
          />
        </View>
      </Card>

      <View style={styles.section}>
        <SectionHeader title={relativeDayLabel(selected, today)} meta={`${doneOnDay.size} done`} />
        {dayHabits.length === 0 ? (
          <Card>
            <EmptyState
              icon="calendar-clear"
              title="Nothing scheduled"
              description="No habits were expected on this day."
            />
          </Card>
        ) : (
          <View style={styles.list}>
            {dayHabits.map((habit) => (
              <HabitRow
                key={habit.id}
                habit={habit}
                completed={doneOnDay.has(habit.id)}
                disabled={!canToggle}
                onToggle={() => onToggle(habit.id)}
                onPress={() => router.push(`/habit/${habit.id}`)}
              />
            ))}
          </View>
        )}
        {!canToggle ? (
          <AppText variant="caption" tone="textMuted">
            Future days cannot be logged ahead of time.
          </AppText>
        ) : null}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: { gap: 4 },
  card: { gap: spacing.md },
  monthBar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.sm },
  monthCenter: { flex: 1, alignItems: 'center' },
  footerRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.md },
  section: { gap: spacing.md },
  list: { gap: spacing.sm + 2 }
});
