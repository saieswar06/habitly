import { useMemo } from 'react';
import type { DateKey } from '../types';
import { useHabitStore } from '../store/useHabitStore';
import { groupCompletionsByDate, groupCompletionsByHabit } from '../utils/stats';

export interface CompletionIndex {
  byDate: Map<DateKey, Set<string>>;
  byHabit: Map<string, Set<DateKey>>;
}

export function useCompletionIndex(): CompletionIndex {
  const completions = useHabitStore((state) => state.completions);

  return useMemo(
    () => ({
      byDate: groupCompletionsByDate(completions),
      byHabit: groupCompletionsByHabit(completions)
    }),
    [completions]
  );
}
