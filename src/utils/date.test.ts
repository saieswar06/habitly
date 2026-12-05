import { describe, expect, it } from 'vitest';
import {
  addDays,
  daysBetween,
  lastNDays,
  monthMatrix,
  parseDateKey,
  relativeDayLabel,
  toDateKey,
  weekStartOf,
  weekdayOf
} from './date';

describe('toDateKey', () => {
  it('pads month and day', () => {
    expect(toDateKey(new Date(2026, 0, 5))).toBe('2026-01-05');
  });

  it('keeps the local calendar day late at night', () => {
    expect(toDateKey(new Date(2026, 6, 1, 23, 59))).toBe('2026-07-01');
  });
});

describe('parseDateKey', () => {
  it('round-trips a key without drift', () => {
    expect(toDateKey(parseDateKey('2026-03-09'))).toBe('2026-03-09');
  });
});

describe('addDays', () => {
  it('crosses a month boundary', () => {
    expect(addDays('2026-01-31', 1)).toBe('2026-02-01');
  });

  it('crosses a year boundary backwards', () => {
    expect(addDays('2026-01-01', -1)).toBe('2025-12-31');
  });
});

describe('daysBetween', () => {
  it('counts forwards', () => {
    expect(daysBetween('2026-01-01', '2026-01-11')).toBe(10);
  });

  it('counts backwards', () => {
    expect(daysBetween('2026-01-11', '2026-01-01')).toBe(-10);
  });

  it('includes the leap day', () => {
    expect(daysBetween('2024-02-28', '2024-03-01')).toBe(2);
  });
});

describe('weekStartOf', () => {
  it('snaps to Monday', () => {
    expect(weekStartOf('2026-01-08', 1)).toBe('2026-01-05');
  });

  it('snaps to Sunday', () => {
    expect(weekStartOf('2026-01-08', 0)).toBe('2026-01-04');
  });

  it('returns the same day when already at the start', () => {
    expect(weekStartOf('2026-01-05', 1)).toBe('2026-01-05');
  });
});

describe('weekdayOf', () => {
  it('reports the weekday index', () => {
    expect(weekdayOf('2026-01-05')).toBe(1);
    expect(weekdayOf('2026-01-04')).toBe(0);
  });
});

describe('lastNDays', () => {
  it('ends on the given day', () => {
    expect(lastNDays(3, '2026-01-05')).toEqual(['2026-01-03', '2026-01-04', '2026-01-05']);
  });
});

describe('monthMatrix', () => {
  it('returns six weeks aligned to the week start', () => {
    const cells = monthMatrix(2026, 0, 1);
    expect(cells).toHaveLength(42);
    expect(cells[0].key).toBe('2025-12-29');
    expect(cells.filter((cell) => cell.inMonth)).toHaveLength(31);
  });

  it('aligns to Sunday when configured', () => {
    expect(monthMatrix(2026, 0, 0)[0].key).toBe('2025-12-28');
  });
});

describe('relativeDayLabel', () => {
  it('names the neighbouring days', () => {
    expect(relativeDayLabel('2026-01-05', '2026-01-05')).toBe('Today');
    expect(relativeDayLabel('2026-01-04', '2026-01-05')).toBe('Yesterday');
    expect(relativeDayLabel('2026-01-06', '2026-01-05')).toBe('Tomorrow');
  });

  it('falls back to a short date further out', () => {
    expect(relativeDayLabel('2026-01-09', '2026-01-05')).toBe('Fri, Jan 9');
  });
});
