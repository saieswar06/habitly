export type DateKey = string;

export type Weekday = 0 | 1 | 2 | 3 | 4 | 5 | 6;

export type Frequency =
  | { type: 'daily' }
  | { type: 'weekdays'; days: Weekday[] }
  | { type: 'timesPerWeek'; count: number };

export const ALARM_SOUND_IDS = ['classic', 'chime', 'pulse', 'sunrise'] as const;

export type AlarmSoundId = (typeof ALARM_SOUND_IDS)[number];

export const DEFAULT_ALARM_SOUND: AlarmSoundId = 'classic';

export function isAlarmSoundId(value: unknown): value is AlarmSoundId {
  return typeof value === 'string' && (ALARM_SOUND_IDS as readonly string[]).includes(value);
}

export interface CustomAlarmSound {
  uri: string;
  name: string;
}

export interface Alarm {
  times: string[];
  days: Weekday[];
  repeatIntervalMinutes?: number | null;
  sound?: AlarmSoundId;
  customSound?: CustomAlarmSound | null;
}

export const CATEGORIES = [
  'fitness',
  'nutrition',
  'sleep',
  'learning',
  'mindfulness',
  'productivity',
  'finance',
  'creative',
  'social',
  'health'
] as const;

export type BuiltInCategory = (typeof CATEGORIES)[number];

export type Category = BuiltInCategory | (string & {});

export const CATEGORY_LABELS: Record<BuiltInCategory, string> = {
  fitness: 'Fitness',
  nutrition: 'Nutrition',
  sleep: 'Sleep',
  learning: 'Learning',
  mindfulness: 'Mindfulness',
  productivity: 'Productivity',
  finance: 'Finance',
  creative: 'Creative',
  social: 'Social',
  health: 'Health'
};

export function isBuiltInCategory(value: string): value is BuiltInCategory {
  return (CATEGORIES as readonly string[]).includes(value);
}

// Icons shown next to category names; custom categories pick one at creation.

export const CATEGORY_ICONS: Record<BuiltInCategory, HabitIcon> = {
  fitness: 'barbell',
  nutrition: 'cafe',
  sleep: 'bed',
  learning: 'book',
  mindfulness: 'leaf',
  productivity: 'timer',
  finance: 'cash',
  creative: 'brush',
  social: 'people',
  health: 'heart'
};

export const HABIT_ICONS = [
  'flame',
  'barbell',
  'walk',
  'bicycle',
  'water',
  'leaf',
  'moon',
  'bed',
  'book',
  'code-slash',
  'brush',
  'musical-notes',
  'cash',
  'heart',
  'people',
  'cafe',
  'globe',
  'timer',
  'sparkles',
  'checkmark-circle'
] as const;

export type HabitIcon = (typeof HABIT_ICONS)[number];

// Icon picker categories — each entry maps to an Ionicons glyph name.
export const HABIT_ICON_CATEGORIES: { label: string; icons: HabitIcon[] }[] = [
  {
    label: 'Health & Fitness',
    icons: ['barbell', 'walk', 'bicycle', 'water', 'heart', 'flame']
  },
  {
    label: 'Learning & Productivity',
    icons: ['book', 'code-slash', 'timer', 'cash', 'globe', 'sparkles']
  },
  {
    label: 'Lifestyle & Mindfulness',
    icons: ['moon', 'bed', 'cafe', 'brush', 'musical-notes', 'leaf']
  },
  {
    label: 'Social & Personal',
    icons: ['people', 'heart', 'sparkles', 'checkmark-circle']
  }
];

export interface Habit {
  id: string;
  name: string;
  notes: string;
  category: Category;
  color: string;
  icon: HabitIcon;
  frequency: Frequency;
  alarm: Alarm | null;
  startDate: DateKey;
  archivedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface Completion {
  id: string;
  habitId: string;
  dateKey: DateKey;
  createdAt: string;
}

export interface HabitInput {
  name: string;
  notes?: string;
  category: Category;
  color: string;
  icon: HabitIcon;
  frequency: Frequency;
  alarm?: Alarm | null;
  startDate?: DateKey;
}

export interface CustomCategoryEntry {
  label: string;
  icon: HabitIcon;
}

export type ThemePreference = 'dark' | 'light';
export type ThemeStylePreference = 
  | 'cherry-cola'
  | 'glacier-blue'
  | 'pistachio'
  | 'lavender';

export interface Preferences {
  displayName: string;
  theme: ThemePreference;
  themeStyle: ThemeStylePreference;
  weekStartsOn: Weekday;
  customCategories: CustomCategoryEntry[];
  defaultAlarmSound: AlarmSoundId;
  customAlarmSound: CustomAlarmSound | null;
}

export const completionId = (habitId: string, dateKey: DateKey): string => `${habitId}:${dateKey}`;
