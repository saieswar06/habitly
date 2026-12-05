import type { Habit } from '../types';
import { percent } from './stats';

export type CoachTone = 'primary' | 'success' | 'warning';

export type DayPart = 'morning' | 'afternoon' | 'evening' | 'night';

export interface StreakRisk {
  name: string;
  streak: number;
}

export interface CoachInput {
  completed: number;
  expected: number;
  streak: number;
  hour: number;
  nextName: string | null;
  atRisk: StreakRisk | null;
}

export interface Coach {
  badge: string;
  headline: string;
  body: string;
  tone: CoachTone;
}

export function dayPart(hour: number): DayPart {
  if (hour < 5) return 'night';
  if (hour < 12) return 'morning';
  if (hour < 17) return 'afternoon';
  if (hour < 22) return 'evening';
  return 'night';
}

const CLOSING_LINE: Record<DayPart, string> = {
  morning: 'The morning is the cheapest momentum you will get today.',
  afternoon: 'A short burst now beats a long one later.',
  evening: 'Evening reps count exactly the same as morning ones.',
  night: 'One tap now keeps the chain intact before the day resets.'
};

// Lowest weekly demand first, so the suggested habit is the smallest possible step.
function effortRank(habit: Habit): number {
  if (habit.frequency.type === 'timesPerWeek') return habit.frequency.count <= 3 ? 0 : 1;
  if (habit.frequency.type === 'weekdays') return 1;
  return 2;
}

export function nextHabit(habits: readonly Habit[], doneIds: ReadonlySet<string>): Habit | null {
  const open = habits.filter((habit) => !doneIds.has(habit.id));
  if (open.length === 0) return null;

  const ordered = [...open].sort((left, right) => effortRank(left) - effortRank(right) || left.name.localeCompare(right.name));
  return ordered[0];
}

export function nextHabitName(habits: readonly Habit[], doneIds: ReadonlySet<string>): string | null {
  return nextHabit(habits, doneIds)?.name ?? null;
}

export function streakAtRisk(
  habits: readonly Habit[],
  doneIds: ReadonlySet<string>,
  streaks: ReadonlyMap<string, number>,
  minimum = 3
): StreakRisk | null {
  let best: StreakRisk | null = null;

  for (const habit of habits) {
    if (doneIds.has(habit.id)) continue;
    const streak = streaks.get(habit.id) ?? 0;
    if (streak < minimum) continue;
    if (best === null || streak > best.streak) best = { name: habit.name, streak };
  }

  return best;
}

export function coachFor({ completed, expected, streak, hour, nextName, atRisk }: CoachInput): Coach {
  const remaining = Math.max(0, expected - completed);
  const part = dayPart(hour);

  if (expected === 0) {
    return {
      badge: 'Rest day',
      headline: 'Nothing scheduled',
      body: 'Recovery is part of the plan. Tomorrow is already queued.',
      tone: 'primary'
    };
  }

  if (remaining === 0) {
    return {
      badge: streak > 0 ? `${streak} day streak` : 'Clean sweep',
      headline: 'Day complete',
      body: `All ${expected} logged. That is how the chain holds.`,
      tone: 'success'
    };
  }

  if (atRisk) {
    return {
      badge: 'Streak at risk',
      headline: `Protect ${atRisk.streak} days`,
      body: `${atRisk.name} is still open. Close it to keep the run alive.`,
      tone: 'warning'
    };
  }

  if (remaining === 1) {
    return {
      badge: 'One to go',
      headline: 'Finish strong',
      body: `${nextName ?? 'One habit'} is the last one standing today.`,
      tone: 'primary'
    };
  }

  if (completed === 0) {
    return part === 'morning'
      ? {
          badge: 'Fresh start',
          headline: 'Start small',
          body: `Begin with ${nextName ?? 'the easiest habit'} — one tap and the day is moving.`,
          tone: 'primary'
        }
      : {
          badge: 'Still time',
          headline: `${expected} waiting`,
          body: CLOSING_LINE[part],
          tone: 'primary'
        };
  }

  return {
    badge: `${percent(completed / expected)}% done`,
    headline: `${remaining} left`,
    body: CLOSING_LINE[part],
    tone: 'primary'
  };
}
