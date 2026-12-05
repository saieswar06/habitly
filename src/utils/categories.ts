import { CATEGORIES, CATEGORY_LABELS, isBuiltInCategory, type Category } from '../types';

export const MAX_CUSTOM_CATEGORIES = 20;
export const MAX_CATEGORY_LABEL_LENGTH = 24;

export interface CategoryOption {
  value: Category;
  label: string;
  custom: boolean;
}

export interface CategoryLabelCheck {
  label: string | null;
  error: string | null;
}

export function categoryLabel(category: Category): string {
  return isBuiltInCategory(category) ? CATEGORY_LABELS[category] : category;
}

export function categoryOptions(customCategories: readonly string[]): CategoryOption[] {
  const options: CategoryOption[] = CATEGORIES.map((category) => ({
    value: category,
    label: CATEGORY_LABELS[category],
    custom: false
  }));
  const seen = new Set<string>(CATEGORIES.map((category) => CATEGORY_LABELS[category].toLowerCase()));
  let customCount = 0;

  for (const entry of customCategories) {
    if (customCount >= MAX_CUSTOM_CATEGORIES) break;
    const label = entry.trim();
    if (label.length === 0) continue;
    const key = label.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    customCount += 1;
    options.push({ value: label, label, custom: true });
  }

  return options;
}

export function normalizeCategoryList(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  const labels: string[] = [];
  const seen = new Set<string>();

  for (const entry of value) {
    if (labels.length >= MAX_CUSTOM_CATEGORIES) break;
    if (typeof entry !== 'string') continue;
    const label = entry.trim().replace(/\s+/g, ' ').slice(0, MAX_CATEGORY_LABEL_LENGTH);
    if (label.length === 0) continue;
    const key = label.toLowerCase();
    if (seen.has(key) || isBuiltInCategory(key)) continue;
    seen.add(key);
    labels.push(label);
  }

  return labels;
}

export function validateCategoryLabel(input: string, taken: readonly string[]): CategoryLabelCheck {
  const label = input.trim().replace(/\s+/g, ' ').slice(0, MAX_CATEGORY_LABEL_LENGTH);
  if (label.length === 0) return { label: null, error: 'Give the category a name.' };

  const key = label.toLowerCase();
  if (isBuiltInCategory(key)) return { label: null, error: 'That category already exists.' };
  if (taken.some((entry) => entry.trim().toLowerCase() === key)) {
    return { label: null, error: 'You already created that category.' };
  }

  return { label, error: null };
}
