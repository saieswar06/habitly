import { describe, expect, it } from 'vitest';
import type { Frequency, Habit } from '../types';
import { coachFor, dayPart, nextHabitName, streakAtRisk } from './motivation';

function habit(id: string, name: string, frequency: Frequency): Habit {
  return {
    id,
    name,
    notes: '',
    category: 'fitness',
    color: '#4C8DFF',
    icon: 'flame',
    frequency,
    alarm: null,
    startDate: '2026-01-01',
    archivedAt: null,
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z'
  };
}

const daily = (id: string, name: string): Habit => habit(id, name, { type: 'daily' });
const weekly = (id: string, name: string, count: number): Habit => habit(id, name, { type: 'timesPerWeek', count });

describe('dayPart', () => {
  it('splits the day into four labelled parts', () => {
    expect(dayPart(3)).toBe('night');
    expect(dayPart(8)).toBe('morning');
    expect(dayPart(12)).toBe('afternoon');
    expect(dayPart(18)).toBe('evening');
    expect(dayPart(23)).toBe('night');
  });
});

describe('nextHabitName', () => {
  it('returns null when everything is done', () => {
    expect(nextHabitName([daily('a', 'Run')], new Set(['a']))).toBeNull();
  });

  it('prefers the lightest weekly demand, then alphabetical order', () => {
    const habits = [daily('a', 'Run'), habit('b', 'Gym', { type: 'weekdays', days: [1, 3, 5] }), weekly('c', 'Journal', 2)];
    expect(nextHabitName(habits, new Set())).toBe('Journal');
  });

  it('skips completed habits and breaks ties alphabetically', () => {
    const habits = [daily('a', 'Zeta'), daily('b', 'Alpha')];
    expect(nextHabitName(habits, new Set())).toBe('Alpha');
    expect(nextHabitName(habits, new Set(['b']))).toBe('Zeta');
  });
});

describe('streakAtRisk', () => {
  const streaks = new Map([
    ['a', 12],
    ['b', 4],
    ['c', 1]
  ]);

  it('returns the longest open streak above the threshold', () => {
    expect(streakAtRisk([daily('a', 'Run'), daily('b', 'Read'), daily('c', 'Walk')], new Set(), streaks)).toEqual({
      name: 'Run',
      streak: 12
    });
  });

  it('ignores habits already completed today', () => {
    expect(streakAtRisk([daily('a', 'Run'), daily('b', 'Read')], new Set(['a']), streaks)?.name).toBe('Read');
  });

  it('ignores streaks below the minimum', () => {
    expect(streakAtRisk([daily('c', 'Walk')], new Set(), streaks)).toBeNull();
  });

  it('honours a custom minimum', () => {
    expect(streakAtRisk([daily('b', 'Read')], new Set(), streaks, 5)).toBeNull();
  });
});

describe('coachFor', () => {
  const base = { completed: 0, expected: 3, streak: 0, hour: 9, nextName: 'Read', atRisk: null };

  it('frames an unscheduled day as recovery', () => {
    const coach = coachFor({ ...base, expected: 0 });
    expect(coach.tone).toBe('primary');
    expect(coach.badge).toBe('Rest day');
    expect(coach.headline).toBe('Nothing scheduled');
  });

  it('celebrates a finished day with the streak', () => {
    const coach = coachFor({ ...base, completed: 3, streak: 9 });
    expect(coach.tone).toBe('success');
    expect(coach.headline).toBe('Day complete');
    expect(coach.badge).toBe('9 day streak');
  });

  it('falls back to a clean sweep badge without a streak', () => {
    expect(coachFor({ ...base, completed: 3 }).badge).toBe('Clean sweep');
  });

  it('warns before celebrating the last remaining habit', () => {
    const coach = coachFor({ ...base, atRisk: { name: 'Read', streak: 6 } });
    expect(coach.tone).toBe('warning');
    expect(coach.badge).toBe('Streak at risk');
    expect(coach.headline).toBe('Protect 6 days');
    expect(coach.body).toContain('Read');
  });

  it('pushes for the final habit', () => {
    const coach = coachFor({ ...base, completed: 2 });
    expect(coach.badge).toBe('One to go');
    expect(coach.body).toContain('Read');
  });

  it('distinguishes a fresh morning from a late start', () => {
    expect(coachFor({ ...base, hour: 7 }).badge).toBe('Fresh start');
    expect(coachFor({ ...base, hour: 15 }).badge).toBe('Still time');
    expect(coachFor({ ...base, hour: 15 }).headline).toBe('3 waiting');
  });

  it('reports the remaining count and completion percentage', () => {
    const coach = coachFor({ ...base, completed: 1, expected: 4 });
    expect(coach.badge).toBe('25% done');
    expect(coach.headline).toBe('3 left');
    expect(coach.tone).toBe('primary');
  });
});
