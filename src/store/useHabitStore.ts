import { create } from 'zustand';
import type { Completion, DateKey, Habit, HabitInput } from '../types';
import { completionId } from '../types';
import { clearAllStorage, loadCompletions, loadHabits, saveCompletions, saveHabits } from '../db/storage';
import { normalizeAlarm } from '../utils/alarm';
import { todayKey } from '../utils/date';

interface HabitState {
  ready: boolean;
  habits: Habit[];
  completions: Completion[];
  hydrate: () => Promise<void>;
  createHabit: (input: HabitInput) => Habit;
  updateHabit: (id: string, patch: Partial<Omit<Habit, 'id' | 'createdAt'>>) => void;
  archiveHabit: (id: string) => void;
  restoreHabit: (id: string) => void;
  deleteHabit: (id: string) => void;
  toggleCompletion: (habitId: string, dateKey: DateKey) => boolean;
  replaceAll: (habits: Habit[], completions: Completion[]) => void;
  resetAll: () => Promise<void>;
}

const createId = (): string => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;

function persist(habits: Habit[], completions: Completion[]): void {
  void saveHabits(habits);
  void saveCompletions(completions);
}

export const useHabitStore = create<HabitState>((set, get) => ({
  ready: false,
  habits: [],
  completions: [],

  hydrate: async () => {
    const [habits, completions] = await Promise.all([loadHabits(), loadCompletions()]);
    set({ habits, completions, ready: true });
  },

  createHabit: (input) => {
    const now = new Date().toISOString();
    const habit: Habit = {
      id: createId(),
      name: input.name.trim(),
      notes: input.notes?.trim() ?? '',
      category: input.category,
      color: input.color,
      icon: input.icon,
      frequency: input.frequency,
      alarm: normalizeAlarm(input.alarm),
      startDate: input.startDate ?? todayKey(),
      archivedAt: null,
      createdAt: now,
      updatedAt: now
    };
    const habits = [...get().habits, habit];
    set({ habits });
    persist(habits, get().completions);
    return habit;
  },

  updateHabit: (id, patch) => {
    const habits = get().habits.map((habit) =>
      habit.id === id ? { ...habit, ...patch, updatedAt: new Date().toISOString() } : habit
    );
    set({ habits });
    persist(habits, get().completions);
  },

  archiveHabit: (id) => get().updateHabit(id, { archivedAt: new Date().toISOString() }),

  restoreHabit: (id) => get().updateHabit(id, { archivedAt: null }),

  deleteHabit: (id) => {
    const habits = get().habits.filter((habit) => habit.id !== id);
    const completions = get().completions.filter((completion) => completion.habitId !== id);
    set({ habits, completions });
    persist(habits, completions);
  },

  toggleCompletion: (habitId, dateKey) => {
    const id = completionId(habitId, dateKey);
    const existing = get().completions.some((completion) => completion.id === id);
    const completions = existing
      ? get().completions.filter((completion) => completion.id !== id)
      : [...get().completions, { id, habitId, dateKey, createdAt: new Date().toISOString() }];
    set({ completions });
    persist(get().habits, completions);
    return !existing;
  },

  replaceAll: (habits, completions) => {
    set({ habits, completions });
    persist(habits, completions);
  },

  resetAll: async () => {
    set({ habits: [], completions: [] });
    await clearAllStorage();
  }
}));
