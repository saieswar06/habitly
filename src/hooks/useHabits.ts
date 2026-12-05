import { useMemo } from 'react';
import type { Habit } from '../types';
import { useHabitStore } from '../store/useHabitStore';

export function useActiveHabits(): Habit[] {
  const habits = useHabitStore((state) => state.habits);
  return useMemo(() => habits.filter((habit) => habit.archivedAt === null), [habits]);
}

export function useArchivedHabits(): Habit[] {
  const habits = useHabitStore((state) => state.habits);
  return useMemo(() => habits.filter((habit) => habit.archivedAt !== null), [habits]);
}

export function useHabit(id: string | undefined): Habit | undefined {
  const habits = useHabitStore((state) => state.habits);
  return useMemo(() => habits.find((habit) => habit.id === id), [habits, id]);
}
