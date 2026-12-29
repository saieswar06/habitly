import {
  CATEGORIES,
  CATEGORY_ICONS,
  CATEGORY_LABELS,
  HABIT_ICONS,
  isBuiltInCategory,
  type Category,
  type CustomCategoryEntry,
  type HabitIcon
} from '../types';

export const MAX_CUSTOM_CATEGORIES = 20;
export const MAX_CATEGORY_LABEL_LENGTH = 24;

export interface CategoryOption {
  value: Category;
  label: string;
  icon: HabitIcon;
  custom: boolean;
}

export interface CategoryLabelCheck {
  label: string | null;
  error: string | null;
}

export function categoryLabel(category: Category): string {
  return isBuiltInCategory(category) ? CATEGORY_LABELS[category] : category;
}

export function categoryOptions(customCategories: readonly CustomCategoryEntry[]): CategoryOption[] {
  const options: CategoryOption[] = CATEGORIES.map((category) => ({
    value: category,
    label: CATEGORY_LABELS[category],
    icon: CATEGORY_ICONS[category],
    custom: false
  }));
  const seen = new Set<string>(CATEGORIES.map((category) => CATEGORY_LABELS[category].toLowerCase()));
  let customCount = 0;

  for (const entry of customCategories) {
    if (customCount >= MAX_CUSTOM_CATEGORIES) break;
    const label = entry.label.trim();
    if (label.length === 0) continue;
    const key = label.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    customCount += 1;
    options.push({ value: label, label, icon: entry.icon, custom: true });
  }

  return options;
}

export function iconForCategory(options: readonly CategoryOption[], category: Category, fallback: HabitIcon): HabitIcon {
  const match = options.find((option) => option.value === category);
  return match ? match.icon : fallback;
}

function isHabitIcon(value: unknown): value is HabitIcon {
  return typeof value === 'string' && (HABIT_ICONS as readonly string[]).includes(value);
}

export function normalizeCategoryList(value: unknown): CustomCategoryEntry[] {
  if (!Array.isArray(value)) return [];
  const entries: CustomCategoryEntry[] = [];
  const seen = new Set<string>();

  for (const raw of value) {
    if (entries.length >= MAX_CUSTOM_CATEGORIES) break;
    // Accept legacy plain strings as well as { label, icon } objects.
    const label =
      typeof raw === 'string'
        ? raw
        : raw && typeof raw === 'object' && typeof (raw as { label?: unknown }).label === 'string'
          ? (raw as { label: string }).label
          : '';
    const clean = label.trim().replace(/\s+/g, ' ').slice(0, MAX_CATEGORY_LABEL_LENGTH);
    if (clean.length === 0) continue;
    const key = clean.toLowerCase();
    if (seen.has(key) || isBuiltInCategory(key)) continue;
    seen.add(key);
    const icon = raw && typeof raw === 'object' ? (raw as { icon?: unknown }).icon : undefined;
    entries.push({ label: clean, icon: isHabitIcon(icon) ? icon : 'sparkles' });
  }

  return entries;
}

export function validateCategoryLabel(input: string, taken: readonly CustomCategoryEntry[]): CategoryLabelCheck {
  const label = input.trim().replace(/\s+/g, ' ').slice(0, MAX_CATEGORY_LABEL_LENGTH);
  if (label.length === 0) return { label: null, error: 'Give the category a name.' };

  const key = label.toLowerCase();
  if (isBuiltInCategory(key)) return { label: null, error: 'That category already exists.' };
  if (taken.some((entry) => entry.label.trim().toLowerCase() === key)) {
    return { label: null, error: 'You already created that category.' };
  }

  return { label, error: null };
}