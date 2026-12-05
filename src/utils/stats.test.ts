import { describe, expect, it } from 'vitest';
import type { Completion, Habit } from '../types';
import {
  categoryBreakdown,
  dailyStats,
  expectedWeight,
  groupCompletionsByDate,
  groupCompletionsByHabit,
  overallStats,
  percent,
  summarizeHabit
} from './stats';

const makeHabit = (overrides: Partial<Habit> = {}): Habit => ({
  id: 'habit-1',
  name: 'Run',
  notes: '',
  category: 'fitness',
  color: '#A78BFA',
  icon: 'walk',
  frequency: { type: 'daily' },
  alarm: null,
  startDate: '2026-01-01',
  archivedAt: null,
  createdAt: '2026-01-01T08:00:00.000Z',
  updatedAt: '2026-01-01T08:00:00.000Z',
  ...overrides
});

const record = (habitId: string, dateKey: string): Completion => ({
  id: `${habitId}:${dateKey}`,
  habitId,
  dateKey,
  createdAt: `${dateKey}T09:00:00.000Z`
});

describe('expectedWeight', () => {
  it('weighs scheduled days as one', () => {
    expect(expectedWeight(makeHabit(), '2026-01-05')).toBe(1);
  });

  it('weighs nothing before the start date', () => {
    expect(expectedWeight(makeHabit(), '2025-12-31')).toBe(0);
  });

  it('weighs unscheduled weekdays as zero', () => {
    const habit = makeHabit({ frequency: { type: 'weekdays', days: [1] } });
    expect(expectedWeight(habit, '2026-01-05')).toBe(1);
    expect(expectedWeight(habit, '2026-01-06')).toBe(0);
  });

  it('spreads weekly targets across the week', () => {
    const habit = makeHabit({ frequency: { type: 'timesPerWeek', count: 3 } });
    expect(expectedWeight(habit, '2026-01-05')).toBeCloseTo(3 / 7, 6);
  });
});

describe('dailyStats', () => {
  const daily = makeHabit();
  const weekly = makeHabit({ id: 'habit-2', frequency: { type: 'timesPerWeek', count: 3 } });

  it('mixes weighted expectations with completions', () => {
    const byDate = groupCompletionsByDate([record('habit-2', '2026-01-05')]);
    const [day] = dailyStats([daily, weekly], byDate, ['2026-01-05']);
    expect(day.expected).toBeCloseTo(1 + 3 / 7, 6);
    expect(day.completed).toBe(1);
    expect(day.ratio).toBeCloseTo(0.7, 4);
  });

  it('clamps the ratio at one', () => {
    const byDate = groupCompletionsByDate([record('habit-2', '2026-01-05')]);
    const [day] = dailyStats([weekly], byDate, ['2026-01-05']);
    expect(day.ratio).toBe(1);
  });

  it('reports zero for days with nothing expected', () => {
    const byDate = groupCompletionsByDate([]);
    const [day] = dailyStats([daily], byDate, ['2025-12-31']);
    expect(day).toMatchObject({ expected: 0, completed: 0, ratio: 0 });
  });
});

describe('overallStats', () => {
  it('counts perfect and active days', () => {
    const habit = makeHabit({ startDate: '2026-01-05' });
    const byDate = groupCompletionsByDate([record('habit-1', '2026-01-05')]);
    const stats = overallStats([habit], byDate, ['2026-01-04', '2026-01-05', '2026-01-06']);
    expect(stats).toMatchObject({ completions: 1, expected: 2, perfectDays: 1, activeDays: 1 });
    expect(stats.rate).toBeCloseTo(0.5, 6);
  });
});

describe('summarizeHabit', () => {
  it('measures the rate only inside the habit lifetime', () => {
    const habit = makeHabit({ startDate: '2026-01-04' });
    const done = groupCompletionsByHabit([record('habit-1', '2026-01-04'), record('habit-1', '2026-01-02')]).get(
      'habit-1'
    ) ?? new Set<string>();
    const summary = summarizeHabit(habit, done, '2026-01-01', '2026-01-06', '2026-01-06');
    expect(summary.expected).toBe(3);
    expect(summary.completions).toBe(1);
    expect(summary.rate).toBeCloseTo(1 / 3, 6);
  });
});

describe('categoryBreakdown', () => {
  it('orders categories by completion count', () => {
    const fitness = makeHabit();
    const sleep = makeHabit({ id: 'habit-2', category: 'sleep' });
    const byDate = groupCompletionsByDate([
      record('habit-1', '2026-01-05'),
      record('habit-1', '2026-01-06'),
      record('habit-2', '2026-01-05')
    ]);
    const result = categoryBreakdown([fitness, sleep], byDate, ['2026-01-05', '2026-01-06']);
    expect(result).toEqual([
      { category: 'fitness', completions: 2 },
      { category: 'sleep', completions: 1 }
    ]);
  });
});

describe('percent', () => {
  it('rounds to a whole percentage', () => {
    expect(percent(0.666)).toBe(67);
    expect(percent(0)).toBe(0);
  });
});
