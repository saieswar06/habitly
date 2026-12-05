import { useCallback, useEffect, useRef } from 'react';
import { AppState } from 'react-native';
import { configureAlarms, syncHabitAlarms } from '../services/alarms';
import { useHabitStore } from '../store/useHabitStore';
import type { Habit } from '../types';
import { alarmFingerprint } from '../utils/alarm';

function signatureOf(habits: readonly Habit[]): string {
  return habits
    .map((habit) =>
      [habit.id, habit.archivedAt ?? '-', habit.name, habit.notes, alarmFingerprint(habit.alarm)].join('|')
    )
    .join(';');
}

export function useAlarmSync(): void {
  const ready = useHabitStore((state) => state.ready);
  const habits = useHabitStore((state) => state.habits);
  const signature = signatureOf(habits);
  const syncedSignature = useRef<string | null>(null);
  const running = useRef(false);

  const sync = useCallback(async () => {
    if (running.current) return;
    running.current = true;
    try {
      await configureAlarms();
      const current = useHabitStore.getState().habits;
      const target = signatureOf(current);
      const count = await syncHabitAlarms(current);
      syncedSignature.current = `${target}#${count}`;
    } finally {
      running.current = false;
    }
  }, []);

  useEffect(() => {
    if (!ready) return;
    if (syncedSignature.current?.startsWith(`${signature}#`)) return;
    void sync();
  }, [ready, signature, sync]);

  useEffect(() => {
    const subscription = AppState.addEventListener('change', (next) => {
      if (next !== 'active') return;
      syncedSignature.current = null;
      void sync();
    });
    return () => subscription.remove();
  }, [sync]);
}
