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
    expect(options[0].value).toBe('fitness');
    expect(options[0].label).toBe('Fitness');
    expect(options[0].custom).toBe(false);
    expect(typeof options[0].icon).toBe('string');
  });

  it('appends custom categories, skipping duplicates of any built-in', () => {
    const options = categoryOptions([
      { label: 'Deep work', icon: 'timer' },
      { label: 'fitness', icon: 'barbell' },
      { label: 'Mindfulness', icon: 'leaf' },
      { label: '  ', icon: 'sparkles' },
      { label: 'Deep work', icon: 'sparkles' }
    ]);
    const custom = options.filter((option) => option.custom).map((option) => option.value);
    expect(custom).toEqual(['Deep work']);
    expect(categoryLabel(options[options.length - 1].value)).toBe('Deep work');
  });

  it('caps how many custom categories are offered', () => {
    const many = Array.from({ length: 40 }, (_, index) => ({ label: `Custom ${index}`, icon: 'sparkles' as const }));
    expect(categoryOptions(many)).toHaveLength(CATEGORIES.length + 20);
  });
});

describe('normalizeCategoryList', () => {
  it('trims, collapses whitespace and drops unusable entries', () => {
    expect(normalizeCategoryList(['  Deep   work ', '', 7, null, 'fitness'])).toEqual([
      { label: 'Deep work', icon: 'sparkles' }
    ]);
  });

  it('keeps the chosen icon for object entries', () => {
    expect(normalizeCategoryList([{ label: 'Music', icon: 'musical-notes' }])).toEqual([
      { label: 'Music', icon: 'musical-notes' }
    ]);
  });

  it('is case-insensitive when deduplicating and keeps one casing', () => {
    expect(normalizeCategoryList(['Music', 'music', 'MUSIC'])).toEqual([{ label: 'Music', icon: 'sparkles' }]);
  });

  it('falls back to an empty list for junk', () => {
    expect(normalizeCategoryList(undefined)).toEqual([]);
    expect(normalizeCategoryList('Music')).toEqual([]);
  });

  it('truncates long labels', () => {
    const [entry] = normalizeCategoryList([`${'a'.repeat(40)}`]);
    expect(entry.label).toHaveLength(24);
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
    expect(validateCategoryLabel('Deep work', [{ label: 'deep work', icon: 'sparkles' }]).error).toBe(
      'You already created that category.'
    );
  });
});