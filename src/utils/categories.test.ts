import { describe, expect, it } from 'vitest';
import { CATEGORIES } from '../types';
import {
  categoryLabel,
  categoryOptions,
  normalizeCategoryList,
  validateCategoryLabel
} from './categories';

describe('categoryLabel', () => {
  it('prettifies the built-in categories', () => {
    expect(categoryLabel('mindfulness')).toBe('Mindfulness');
    expect(categoryLabel('fitness')).toBe('Fitness');
  });

  it('returns custom labels untouched', () => {
    expect(categoryLabel('Deep work')).toBe('Deep work');
  });
});

describe('categoryOptions', () => {
  it('lists the built-ins first', () => {
    const options = categoryOptions([]);
    expect(options).toHaveLength(CATEGORIES.length);
    expect(options[0]).toEqual({ value: 'fitness', label: 'Fitness', custom: false });
  });

  it('appends custom categories, skipping duplicates of any built-in', () => {
    const options = categoryOptions(['Deep work', 'fitness', 'Mindfulness', '  ', 'Deep work']);
    const custom = options.filter((option) => option.custom).map((option) => option.value);
    expect(custom).toEqual(['Deep work']);
    expect(categoryLabel(options[options.length - 1].value)).toBe('Deep work');
  });

  it('caps how many custom categories are offered', () => {
    const many = Array.from({ length: 40 }, (_, index) => `Custom ${index}`);
    expect(categoryOptions(many)).toHaveLength(CATEGORIES.length + 20);
  });
});

describe('normalizeCategoryList', () => {
  it('trims, collapses whitespace and drops unusable entries', () => {
    expect(normalizeCategoryList(['  Deep   work ', '', 7, null, 'fitness'])).toEqual(['Deep work']);
  });

  it('is case-insensitive when deduplicating and keeps one casing', () => {
    expect(normalizeCategoryList(['Music', 'music', 'MUSIC'])).toEqual(['Music']);
  });

  it('falls back to an empty list for junk', () => {
    expect(normalizeCategoryList(undefined)).toEqual([]);
    expect(normalizeCategoryList('Music')).toEqual([]);
  });

  it('truncates long labels', () => {
    const [label] = normalizeCategoryList([`${'a'.repeat(40)}`]);
    expect(label).toHaveLength(24);
  });
});

describe('validateCategoryLabel', () => {
  it('accepts a fresh label and cleans it up', () => {
    expect(validateCategoryLabel('  Deep   work  ', [])).toEqual({ label: 'Deep work', error: null });
  });

  it('rejects empty input', () => {
    expect(validateCategoryLabel('   ', [])).toEqual({ label: null, error: 'Give the category a name.' });
  });

  it('rejects names that collide with a built-in or an existing custom one', () => {
    expect(validateCategoryLabel('Fitness', []).error).toBe('That category already exists.');
    expect(validateCategoryLabel('Deep work', ['deep work']).error).toBe('You already created that category.');
  });
});
