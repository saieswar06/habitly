import type { DateKey, Weekday } from '../types';

const MONTHS_LONG = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December'
] as const;

const MONTHS_SHORT = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec'
] as const;

const WEEKDAYS_LONG = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'] as const;
const WEEKDAYS_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] as const;

const pad = (value: number): string => `${value}`.padStart(2, '0');

export function toDateKey(date: Date): DateKey {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export function parseDateKey(key: DateKey): Date {
  const [year, month, day] = key.split('-').map(Number);
  return new Date(year, month - 1, day);
}

export function todayKey(now: Date = new Date()): DateKey {
  return toDateKey(now);
}

export function addDays(key: DateKey, days: number): DateKey {
  const date = parseDateKey(key);
  date.setDate(date.getDate() + days);
  return toDateKey(date);
}

export function daysBetween(from: DateKey, to: DateKey): number {
  return Math.round((parseDateKey(to).getTime() - parseDateKey(from).getTime()) / 86400000);
}

export function weekdayOf(key: DateKey): Weekday {
  return parseDateKey(key).getDay() as Weekday;
}

export function weekStartOf(key: DateKey, weekStartsOn: Weekday = 1): DateKey {
  const offset = (weekdayOf(key) - weekStartsOn + 7) % 7;
  return addDays(key, -offset);
}

export function weekdayLabels(weekStartsOn: Weekday = 1, short = true): string[] {
  const labels = short ? WEEKDAYS_SHORT : WEEKDAYS_LONG;
  return Array.from({ length: 7 }, (_, index) => labels[(weekStartsOn + index) % 7]);
}

export function rangeKeys(from: DateKey, to: DateKey): DateKey[] {
  const total = daysBetween(from, to);
  if (total < 0) return [];
  return Array.from({ length: total + 1 }, (_, index) => addDays(from, index));
}

export function lastNDays(count: number, end: DateKey = todayKey()): DateKey[] {
  return Array.from({ length: count }, (_, index) => addDays(end, index - (count - 1)));
}

export function formatMonthYear(year: number, month: number): string {
  return `${MONTHS_LONG[month]} ${year}`;
}

export function formatMonthShortDay(key: DateKey): string {
  const date = parseDateKey(key);
  return `${MONTHS_SHORT[date.getMonth()]} ${date.getDate()}`;
}

export function formatShortDate(key: DateKey): string {
  const date = parseDateKey(key);
  return `${WEEKDAYS_SHORT[date.getDay()]}, ${MONTHS_SHORT[date.getMonth()]} ${date.getDate()}`;
}

export function formatLongDate(key: DateKey): string {
  const date = parseDateKey(key);
  return `${WEEKDAYS_LONG[date.getDay()]}, ${MONTHS_LONG[date.getMonth()]} ${date.getDate()}`;
}

export function monthMatrix(year: number, month: number, weekStartsOn: Weekday = 1): { key: DateKey; inMonth: boolean }[] {
  const firstOfMonth = toDateKey(new Date(year, month, 1));
  const offset = (weekdayOf(firstOfMonth) - weekStartsOn + 7) % 7;
  const gridStart = addDays(firstOfMonth, -offset);
  return Array.from({ length: 42 }, (_, index) => {
    const key = addDays(gridStart, index);
    const date = parseDateKey(key);
    return { key, inMonth: date.getFullYear() === year && date.getMonth() === month };
  });
}

export function shiftMonth(year: number, month: number, delta: number): { year: number; month: number } {
  const date = new Date(year, month + delta, 1);
  return { year: date.getFullYear(), month: date.getMonth() };
}

export function isToday(key: DateKey, today: DateKey = todayKey()): boolean {
  return key === today;
}

export function isFuture(key: DateKey, today: DateKey = todayKey()): boolean {
  return key > today;
}

export function relativeDayLabel(key: DateKey, today: DateKey = todayKey()): string {
  const delta = daysBetween(today, key);
  if (delta === 0) return 'Today';
  if (delta === -1) return 'Yesterday';
  if (delta === 1) return 'Tomorrow';
  return formatShortDate(key);
}

export function greetingForHour(hour: number): string {
  if (hour < 5) return 'Late night';
  if (hour < 12) return 'Good morning';
  if (hour < 18) return 'Good afternoon';
  return 'Good evening';
}
