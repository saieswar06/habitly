import type { DateKey, Habit, Weekday } from '../types';
import { addDays, daysBetween, weekStartOf } from './date';
import { isActiveOn, isScheduledOn } from './frequency';

const MAX_LOOKBACK_DAYS = 3650;
const MAX_LOOKBACK_WEEKS = 520;

export interface StreakSummary {
  current: number;
  longest: number;
}

function countInWeek(completedDates: ReadonlySet<DateKey>, weekStart: DateKey, habit: Habit): number {
  let total = 0;
  for (let index = 0; index < 7; index += 1) {
    const key = addDays(weekStart, index);
    if (isActiveOn(habit, key) && completedDates.has(key)) total += 1;
  }
  return total;
}

function dayStreak(habit: Habit, completedDates: ReadonlySet<DateKey>, today: DateKey): number {
  let streak = 0;
  let cursor = completedDates.has(today) ? today : addDays(today, -1);

  for (let index = 0; index < MAX_LOOKBACK_DAYS; index += 1) {
    if (!isActiveOn(habit, cursor)) break;
    if (!isScheduledOn(habit, cursor)) {
      cursor = addDays(cursor, -1);
      continue;
    }
    if (!completedDates.has(cursor)) break;
    streak += 1;
    cursor = addDays(cursor, -1);
  }

  return streak;
}

// A times-per-week habit is measured in whole weeks: the running week only counts once
// its target is hit, and an unfinished week never breaks the streak.
function weekStreak(habit: Habit, completedDates: ReadonlySet<DateKey>, today: DateKey, weekStartsOn: Weekday): number {
  const target = habit.frequency.type === 'timesPerWeek' ? habit.frequency.count : 1;
  if (target <= 0) return 0;

  const currentWeekStart = weekStartOf(today, weekStartsOn);
  let streak = countInWeek(completedDates, currentWeekStart, habit) >= target ? 1 : 0;
  let cursor = addDays(currentWeekStart, -7);

  for (let index = 0; index < MAX_LOOKBACK_WEEKS; index += 1) {
    if (cursor < weekStartOf(habit.startDate, weekStartsOn)) break;
    if (countInWeek(completedDates, cursor, habit) < target) break;
    streak += 1;
    cursor = addDays(cursor, -7);
  }

  return streak;
}

function bestWeekStreak(
  habit: Habit,
  completedDates: ReadonlySet<DateKey>,
  today: DateKey,
  weekStartsOn: Weekday
): number {
  const target = habit.frequency.type === 'timesPerWeek' ? habit.frequency.count : 1;
  if (target <= 0) return 0;

  const firstWeek = weekStartOf(habit.startDate, weekStartsOn);
  const currentWeek = weekStartOf(today, weekStartsOn);
  let best = 0;
  let run = 0;
  let cursor = firstWeek;

  for (let index = 0; index < MAX_LOOKBACK_WEEKS && cursor <= currentWeek; index += 1) {
    if (countInWeek(completedDates, cursor, habit) >= target) {
      run += 1;
      if (run > best) best = run;
    } else {
      run = 0;
    }
    cursor = addDays(cursor, 7);
  }

  return best;
}

export function currentStreak(
  habit: Habit,
  completedDates: ReadonlySet<DateKey>,
  today: DateKey,
  weekStartsOn: Weekday = 1
): number {
  if (habit.frequency.type === 'timesPerWeek') return weekStreak(habit, completedDates, today, weekStartsOn);
  return dayStreak(habit, completedDates, today);
}

export function longestStreak(
  habit: Habit,
  completedDates: ReadonlySet<DateKey>,
  today: DateKey,
  weekStartsOn: Weekday = 1
): number {
  if (habit.frequency.type === 'timesPerWeek') {
    return bestWeekStreak(habit, completedDates, today, weekStartsOn);
  }

  let best = 0;
  let run = 0;
  const span = Math.max(0, daysBetween(habit.startDate, today));

  for (let index = 0; index <= span; index += 1) {
    const key = addDays(habit.startDate, index);
    if (!isActiveOn(habit, key)) break;
    if (!isScheduledOn(habit, key)) continue;
    if (completedDates.has(key)) {
      run += 1;
      if (run > best) best = run;
    } else {
      run = 0;
    }
  }

  return best;
}

export function streakSummary(
  habit: Habit,
  completedDates: ReadonlySet<DateKey>,
  today: DateKey,
  weekStartsOn: Weekday = 1
): StreakSummary {
  return {
    current: currentStreak(habit, completedDates, today, weekStartsOn),
    longest: longestStreak(habit, completedDates, today, weekStartsOn)
  };
}
