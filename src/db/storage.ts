import AsyncStorage from '@react-native-async-storage/async-storage';
import type { Completion, Habit, Preferences } from '../types';
import { normalizeAlarm } from '../utils/alarm';
import { normalizeCategoryList } from '../utils/categories';

const KEYS = {
  habits: 'habitly:v2:habits',
  completions: 'habitly:v2:completions',
  preferences: 'habitly:v2:preferences'
} as const;

const LEGACY_KEYS = {
  habits: 'habitly:v1:habits',
  completions: 'habitly:v1:completions',
  preferences: 'habitly:v1:preferences'
} as const;

async function readRaw(key: string): Promise<string | null> {
  try {
    return await AsyncStorage.getItem(key);
  } catch {
    return null;
  }
}

async function readJson<T>(key: string, legacyKey: string, fallback: T): Promise<T> {
  const current = await readRaw(key);
  const legacy = current === null ? await readRaw(legacyKey) : null;
  const source = current ?? legacy;
  if (source === null) return fallback;
  try {
    const parsed: unknown = JSON.parse(source);
    if (parsed === null || parsed === undefined) return fallback;
    if (legacy !== null) await writeJson(key, parsed);
    return parsed as T;
  } catch {
    return fallback;
  }
}

async function writeJson(key: string, value: unknown): Promise<void> {
  try {
    await AsyncStorage.setItem(key, JSON.stringify(value));
  } catch {
    return;
  }
}

function normalizeHabit(habit: Habit): Habit {
  const clean: Habit = { ...habit };
  delete (clean as { reminders?: unknown }).reminders;
  clean.alarm = normalizeAlarm((habit as { alarm?: unknown }).alarm);
  return clean;
}

export async function loadHabits(): Promise<Habit[]> {
  const habits = await readJson<Habit[]>(KEYS.habits, LEGACY_KEYS.habits, []);
  if (!Array.isArray(habits)) return [];
  return habits.map(normalizeHabit);
}

export async function saveHabits(habits: readonly Habit[]): Promise<void> {
  await writeJson(KEYS.habits, habits);
}

export async function loadCompletions(): Promise<Completion[]> {
  const completions = await readJson<Completion[]>(KEYS.completions, LEGACY_KEYS.completions, []);
  return Array.isArray(completions) ? completions : [];
}

export async function saveCompletions(completions: readonly Completion[]): Promise<void> {
  await writeJson(KEYS.completions, completions);
}

export async function loadPreferences(): Promise<Partial<Preferences>> {
  const stored = await readJson<Partial<Preferences>>(KEYS.preferences, LEGACY_KEYS.preferences, {});
  const clean = { ...stored } as Partial<Preferences> & { hapticsEnabled?: unknown };
  delete clean.hapticsEnabled;
  return {
    ...clean,
    customCategories: normalizeCategoryList(clean.customCategories)
  };
}

export async function savePreferences(preferences: Preferences): Promise<void> {
  await writeJson(KEYS.preferences, preferences);
}

export async function clearAllStorage(): Promise<void> {
  try {
    await AsyncStorage.removeMany([
      KEYS.habits,
      KEYS.completions,
      LEGACY_KEYS.habits,
      LEGACY_KEYS.completions
    ]);
  } catch {
    return;
  }
}
