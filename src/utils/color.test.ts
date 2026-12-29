import { describe, expect, it } from 'vitest';
import { readableForeground } from './color';

describe('readableForeground', () => {
  it('chooses readable foregrounds for the organic palette', () => {
    expect(readableForeground('#315C49')).toBe('#FFFFFF');
    expect(readableForeground('#A8BDA9')).toBe('#15240F');
  });

  it('uses white for invalid colors', () => {
    expect(readableForeground('green')).toBe('#FFFFFF');
  });
});
