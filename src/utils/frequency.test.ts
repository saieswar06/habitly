import { describe, expect, it } from 'vitest';
import type { Habit } from '../types';
import {
  expectedDateKeys,
  frequencyLabel,
  frequencySummary,
  isActiveOn,
  isScheduledOn
} from './frequency';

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

describe('isActiveOn', () => {
  it('ignores days before the start date', () => {
    const habit = makeHabit();
    expect(isActiveOn(habit, '2025-12-31')).toBe(false);
    expect(isActiveOn(habit, '2026-01-01')).toBe(true);
  });

  it('stops counting after the archive date', () => {
    const habit = makeHabit({ archivedAt: '2026-02-10T12:00:00.000Z' });
    expect(isActiveOn(habit, '2026-02-10')).toBe(true);
    expect(isActiveOn(habit, '2026-02-11')).toBe(false);
  });
});

describe('isScheduledOn', () => {
  it('schedules daily habits on every active day', () => {
    const habit = makeHabit();
    expect(isScheduledOn(habit, '2026-01-01')).toBe(true);
    expect(isScheduledOn(habit, '2026-01-04')).toBe(true);
  });

  it('respects selected weekdays', () => {
    const habit = makeHabit({ frequency: { type: 'weekdays', days: [1, 3, 5] } });
    expect(isScheduledOn(habit, '2026-01-05')).toBe(true);
    expect(isScheduledOn(habit, '2026-01-06')).toBe(false);
  });

  it('treats any day as eligible for times-per-week habits', () => {
    const habit = makeHabit({ frequency: { type: 'timesPerWeek', count: 3 } });
    expect(isScheduledOn(habit, '2026-01-07')).toBe(true);
    expect(isScheduledOn(habit, '2025-12-31')).toBe(false);
  });
});

describe('expectedDateKeys', () => {
  it('lists only scheduled days inside the range', () => {
    const habit = makeHabit({ frequency: { type: 'weekdays', days: [1, 5] }, startDate: '2026-01-05' });
    expect(expectedDateKeys(habit, '2026-01-01', '2026-01-11')).toEqual(['2026-01-05', '2026-01-09']);
  });
});

describe('frequencyLabel', () => {
  it('collapses full week sets', () => {
    expect(frequencyLabel({ type: 'daily' })).toBe('Every day');
    expect(frequencyLabel({ type: 'weekdays', days: [0, 1, 2, 3, 4, 5, 6] })).toBe('Every day');
  });

  it('names the weekdays and weekend presets', () => {
    expect(frequencyLabel({ type: 'weekdays', days: [1, 2, 3, 4, 5] })).toBe('Weekdays');
    expect(frequencyLabel({ type: 'weekdays', days: [6, 0] })).toBe('Weekends');
  });

  it('joins custom days in week order', () => {
    expect(frequencyLabel({ type: 'weekdays', days: [3, 1] })).toBe('Mon, Wed');
  });

  it('describes weekly targets', () => {
    expect(frequencyLabel({ type: 'timesPerWeek', count: 4 })).toBe('4× per week');
  });
});

describe('frequencySummary', () => {
  it('summarises each frequency type', () => {
    expect(frequencySummary({ type: 'daily' })).toBe('Daily');
    expect(frequencySummary({ type: 'weekdays', days: [1, 2, 3] })).toBe('3 days a week');
    expect(frequencySummary({ type: 'timesPerWeek', count: 2 })).toBe('2× a week');
  });
});
