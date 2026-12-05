import type { DateKey, Frequency, Habit, Weekday } from '../types';
import { addDays, toDateKey, weekdayOf } from './date';

export const WEEKDAY_NAMES: Record<Weekday, string> = {
  0: 'Sunday',
  1: 'Monday',
  2: 'Tuesday',
  3: 'Wednesday',
  4: 'Thursday',
  5: 'Friday',
  6: 'Saturday'
};

export const WEEKDAY_SHORT: Record<Weekday, string> = {
  0: 'Sun',
  1: 'Mon',
  2: 'Tue',
  3: 'Wed',
  4: 'Thu',
  5: 'Fri',
  6: 'Sat'
};

export function archivedDateKey(habit: Habit): DateKey | null {
  return habit.archivedAt ? toDateKey(new Date(habit.archivedAt)) : null;
}

export function isActiveOn(habit: Habit, dateKey: DateKey): boolean {
  if (dateKey < habit.startDate) return false;
  const archived = archivedDateKey(habit);
  if (archived && dateKey > archived) return false;
  return true;
}

export function isScheduledOn(habit: Habit, dateKey: DateKey): boolean {
  if (!isActiveOn(habit, dateKey)) return false;
  const { frequency } = habit;
  switch (frequency.type) {
    case 'daily':
      return true;
    case 'weekdays':
      return frequency.days.includes(weekdayOf(dateKey));
    case 'timesPerWeek':
      return frequency.count > 0;
  }
}

export function expectedDateKeys(habit: Habit, from: DateKey, to: DateKey): DateKey[] {
  const keys: DateKey[] = [];
  let cursor = from;
  let guard = 0;
  while (cursor <= to && guard < 4000) {
    if (isScheduledOn(habit, cursor)) keys.push(cursor);
    cursor = addDays(cursor, 1);
    guard += 1;
  }
  return keys;
}

export function frequencyLabel(frequency: Frequency): string {
  switch (frequency.type) {
    case 'daily':
      return 'Every day';
    case 'weekdays': {
      if (frequency.days.length === 0) return 'No days selected';
      if (frequency.days.length === 7) return 'Every day';
      const sorted = [...frequency.days].sort((a, b) => a - b);
      const isWeekdaysOnly = sorted.length === 5 && sorted.every((day) => day >= 1 && day <= 5);
      if (isWeekdaysOnly) return 'Weekdays';
      const isWeekend = sorted.length === 2 && sorted.includes(0) && sorted.includes(6);
      if (isWeekend) return 'Weekends';
      return sorted.map((day) => WEEKDAY_SHORT[day]).join(', ');
    }
    case 'timesPerWeek':
      return `${frequency.count}× per week`;
  }
}

export function frequencySummary(frequency: Frequency): string {
  switch (frequency.type) {
    case 'daily':
      return 'Daily';
    case 'weekdays':
      return frequency.days.length === 7 ? 'Daily' : `${frequency.days.length} days a week`;
    case 'timesPerWeek':
      return `${frequency.count}× a week`;
  }
}
