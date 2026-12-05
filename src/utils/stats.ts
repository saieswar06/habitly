import type { Category, Completion, DateKey, Habit } from '../types';
import { rangeKeys } from './date';
import { isActiveOn, isScheduledOn } from './frequency';
import { currentStreak, longestStreak } from './streaks';

export interface DayStat {
  dateKey: DateKey;
  expected: number;
  completed: number;
  ratio: number;
}

export interface HabitSummary {
  habit: Habit;
  completions: number;
  expected: number;
  rate: number;
  currentStreak: number;
  longestStreak: number;
}

export interface OverallStats {
  completions: number;
  expected: number;
  rate: number;
  perfectDays: number;
  activeDays: number;
}

export function groupCompletionsByHabit(completions: readonly Completion[]): Map<string, Set<DateKey>> {
  const map = new Map<string, Set<DateKey>>();
  for (const completion of completions) {
    const set = map.get(completion.habitId) ?? new Set<DateKey>();
    set.add(completion.dateKey);
    map.set(completion.habitId, set);
  }
  return map;
}

export function groupCompletionsByDate(completions: readonly Completion[]): Map<DateKey, Set<string>> {
  const map = new Map<DateKey, Set<string>>();
  for (const completion of completions) {
    const set = map.get(completion.dateKey) ?? new Set<string>();
    set.add(completion.habitId);
    map.set(completion.dateKey, set);
  }
  return map;
}

// Sub-daily frequencies are weighted so a "3x per week" habit neither fills nor
// empties a single day's ratio on its own.
export function expectedWeight(habit: Habit, dateKey: DateKey): number {
  if (!isActiveOn(habit, dateKey)) return 0;
  if (habit.frequency.type === 'timesPerWeek') return habit.frequency.count / 7;
  return isScheduledOn(habit, dateKey) ? 1 : 0;
}

export function dailyStats(
  habits: readonly Habit[],
  byDate: ReadonlyMap<DateKey, ReadonlySet<string>>,
  keys: readonly DateKey[]
): DayStat[] {
  return keys.map((dateKey) => {
    let expected = 0;
    let completed = 0;
    const done = byDate.get(dateKey);

    for (const habit of habits) {
      const weight = expectedWeight(habit, dateKey);
      if (weight === 0) continue;
      expected += weight;
      if (done?.has(habit.id)) completed += 1;
    }

    return {
      dateKey,
      expected,
      completed,
      ratio: expected === 0 ? 0 : Math.min(1, completed / expected)
    };
  });
}

export function overallStats(
  habits: readonly Habit[],
  byDate: ReadonlyMap<DateKey, ReadonlySet<string>>,
  keys: readonly DateKey[]
): OverallStats {
  const series = dailyStats(habits, byDate, keys);
  const completions = series.reduce((total, day) => total + day.completed, 0);
  const expected = series.reduce((total, day) => total + day.expected, 0);

  return {
    completions,
    expected,
    rate: expected === 0 ? 0 : Math.min(1, completions / expected),
    perfectDays: series.filter((day) => day.expected > 0 && day.completed >= day.expected).length,
    activeDays: series.filter((day) => day.completed > 0).length
  };
}

export function summarizeHabit(
  habit: Habit,
  completedDates: ReadonlySet<DateKey>,
  from: DateKey,
  to: DateKey,
  today: DateKey
): HabitSummary {
  let expected = 0;
  let completions = 0;

  for (const key of rangeKeys(from, to)) {
    const weight = expectedWeight(habit, key);
    if (weight === 0) continue;
    expected += weight;
    if (completedDates.has(key)) completions += 1;
  }

  return {
    habit,
    completions,
    expected,
    rate: expected === 0 ? 0 : Math.min(1, completions / expected),
    currentStreak: currentStreak(habit, completedDates, today),
    longestStreak: longestStreak(habit, completedDates, today)
  };
}

export function habitSummaries(
  habits: readonly Habit[],
  grouped: ReadonlyMap<string, ReadonlySet<DateKey>>,
  from: DateKey,
  to: DateKey,
  today: DateKey
): HabitSummary[] {
  return habits
    .map((habit) => summarizeHabit(habit, grouped.get(habit.id) ?? new Set<DateKey>(), from, to, today))
    .sort((left, right) => right.rate - left.rate);
}

export function categoryBreakdown(
  habits: readonly Habit[],
  byDate: ReadonlyMap<DateKey, ReadonlySet<string>>,
  keys: readonly DateKey[]
): { category: Category; completions: number }[] {
  const totals = new Map<Category, number>();

  for (const key of keys) {
    const done = byDate.get(key);
    if (!done) continue;
    for (const habit of habits) {
      if (!done.has(habit.id)) continue;
      totals.set(habit.category, (totals.get(habit.category) ?? 0) + 1);
    }
  }

  return [...totals.entries()]
    .map(([category, completions]) => ({ category, completions }))
    .sort((left, right) => right.completions - left.completions);
}

export function percent(value: number): number {
  return Math.round(value * 100);
}
