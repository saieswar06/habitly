import { describe, expect, it } from 'vitest';
import { readableForeground } from './color';

describe('readableForeground', () => {
  it('chooses a dark foreground for Spotify green and a white one for dark habit colors', () => {
    expect(readableForeground('#1DB954')).toBe('#15240F');
    expect(readableForeground('#2878B9')).toBe('#FFFFFF');
  });

  it('uses white for invalid colors', () => {
    expect(readableForeground('green')).toBe('#FFFFFF');
  });
});
