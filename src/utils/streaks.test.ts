import { describe, expect, it } from 'vitest';
import type { Habit } from '../types';
import { currentStreak, longestStreak, streakSummary } from './streaks';

const makeHabit = (overrides: Partial<Habit> = {}): Habit => ({
  id: 'habit-1',
  name: 'Run',
  notes: '',
  category: 'fitness',
  color: '#A78BFA',
  icon: 'walk',
  frequency: { type: 'daily' },
  alarm: null,
  startDate: '2025-12-01',
  archivedAt: null,
  createdAt: '2025-12-01T08:00:00.000Z',
  updatedAt: '2025-12-01T08:00:00.000Z',
  ...overrides
});

const dates = (...keys: string[]): Set<string> => new Set(keys);

describe('currentStreak for day-based habits', () => {
  it('counts consecutive completed days back from today', () => {
    const habit = makeHabit();
    expect(currentStreak(habit, dates('2026-01-05', '2026-01-04', '2026-01-03'), '2026-01-05')).toBe(3);
  });

  it('still counts the chain when today is not logged yet', () => {
    const habit = makeHabit();
    expect(currentStreak(habit, dates('2026-01-04', '2026-01-03'), '2026-01-05')).toBe(2);
  });

  it('breaks on the first missed scheduled day', () => {
    const habit = makeHabit();
    expect(currentStreak(habit, dates('2026-01-05', '2026-01-03'), '2026-01-05')).toBe(1);
  });

  it('skips unscheduled weekdays instead of breaking', () => {
    const habit = makeHabit({ frequency: { type: 'weekdays', days: [1, 2, 3, 4, 5] } });
    expect(currentStreak(habit, dates('2026-01-02', '2026-01-01'), '2026-01-05')).toBe(2);
  });

  it('never counts future completions', () => {
    const habit = makeHabit();
    expect(currentStreak(habit, dates('2026-01-06', '2026-01-07'), '2026-01-05')).toBe(0);
  });

  it('is zero before the habit started', () => {
    const habit = makeHabit({ startDate: '2026-01-01' });
    expect(currentStreak(habit, dates('2025-12-20'), '2025-12-20')).toBe(0);
  });
});

describe('currentStreak for times-per-week habits', () => {
  const weekly = makeHabit({ frequency: { type: 'timesPerWeek', count: 3 } });

  it('counts completed whole weeks only', () => {
    const done = dates(
      '2025-12-29',
      '2025-12-31',
      '2026-01-02',
      '2025-12-22',
      '2025-12-24',
      '2025-12-26',
      '2025-12-15',
      '2025-12-17'
    );
    expect(currentStreak(weekly, done, '2026-01-07', 1)).toBe(2);
  });

  it('does not break the streak while the current week is unfinished', () => {
    const done = dates('2026-01-06', '2025-12-29', '2025-12-31', '2026-01-02');
    expect(currentStreak(weekly, done, '2026-01-07', 1)).toBe(1);
  });

  it('adds the running week once the target is met', () => {
    const done = dates('2026-01-05', '2026-01-06', '2026-01-07', '2025-12-29', '2025-12-31', '2026-01-02');
    expect(currentStreak(weekly, done, '2026-01-07', 1)).toBe(2);
  });

  it('honours the configured week start', () => {
    const count = dates('2026-01-04', '2026-01-03', '2026-01-02');
    expect(currentStreak(weekly, count, '2026-01-05', 0)).toBe(0);
    expect(currentStreak(weekly, count, '2026-01-05', 1)).toBe(1);
  });
});

describe('longestStreak', () => {
  it('finds the best run of scheduled days', () => {
    const habit = makeHabit({ startDate: '2025-12-29' });
    const done = dates('2025-12-29', '2025-12-30', '2025-12-31', '2026-01-02', '2026-01-03');
    expect(longestStreak(habit, done, '2026-01-05')).toBe(3);
  });

  it('ignores unscheduled days for weekday habits', () => {
    const habit = makeHabit({ frequency: { type: 'weekdays', days: [1, 2, 3, 4, 5] }, startDate: '2025-12-29' });
    const done = dates('2026-01-01', '2026-01-02', '2026-01-05');
    expect(longestStreak(habit, done, '2026-01-05')).toBe(3);
  });

  it('reports the best streak of whole weeks for weekly habits', () => {
    const habit = makeHabit({ frequency: { type: 'timesPerWeek', count: 2 } });
    const done = dates(
      '2025-12-01',
      '2025-12-03',
      '2025-12-08',
      '2025-12-10',
      '2025-12-15',
      '2025-12-17',
      '2025-12-29',
      '2025-12-31'
    );
    expect(longestStreak(habit, done, '2026-01-07', 1)).toBe(3);
  });
});

describe('streakSummary', () => {
  it('returns current and longest together', () => {
    const habit = makeHabit({ startDate: '2025-12-29' });
    const done = dates('2025-12-29', '2025-12-30', '2025-12-31', '2026-01-02', '2026-01-03', '2026-01-04', '2026-01-05');
    expect(streakSummary(habit, done, '2026-01-05')).toEqual({ current: 4, longest: 4 });
  });
});
