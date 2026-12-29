import { describe, expect, it } from 'vitest';
import type { Alarm } from '../types';
import { DEFAULT_ALARM_SOUND } from '../types';
import {
  alarmDaysLabel,
  alarmFingerprint,
  alarmRepeatLabel,
  alarmRepeatTimes,
  alarmSummary,
  defaultAlarmDays,
  formatAlarmTime,
  nextAlarmCountdownLabel,
  nextAlarmDate,
  nextAlarmLabel,
  normalizeAlarm,
  normalizeCustomAlarmSound,
  occursOn,
  parseAlarmTime,
  setAlarmTime12h,
  shiftAlarmTime,
  sortDays
} from './alarm';

const alarm = (overrides: Partial<Alarm> = {}): Alarm => ({
  times: ['07:00'],
  days: [0, 1, 2, 3, 4, 5, 6],
  ...overrides
});

describe('parseAlarmTime', () => {
  it('reads a 24-hour clock value', () => {
    expect(parseAlarmTime('06:45')).toEqual({ hour: 6, minute: 45 });
    expect(parseAlarmTime('23:59')).toEqual({ hour: 23, minute: 59 });
  });

  it('falls back to the default for malformed input', () => {
    expect(parseAlarmTime('7:00')).toEqual({ hour: 7, minute: 0 });
    expect(parseAlarmTime('24:00')).toEqual({ hour: 7, minute: 0 });
    expect(parseAlarmTime('')).toEqual({ hour: 7, minute: 0 });
  });
});

describe('formatAlarmTime', () => {
  it('formats midnight and noon without a zero hour', () => {
    expect(formatAlarmTime('00:05')).toBe('12:05 AM');
    expect(formatAlarmTime('12:00')).toBe('12:00 PM');
    expect(formatAlarmTime('07:30')).toBe('7:30 AM');
    expect(formatAlarmTime('19:45')).toBe('7:45 PM');
  });
});

describe('shiftAlarmTime', () => {
  it('nudges minutes inside the hour', () => {
    expect(shiftAlarmTime('07:10', 5)).toBe('07:15');
    expect(shiftAlarmTime('07:10', -15)).toBe('06:55');
  });

  describe('alarmRepeatTimes', () => {
    it('repeats from the start time without crossing midnight', () => {
      expect(alarmRepeatTimes('09:00', 180)).toEqual(['09:00', '12:00', '15:00', '18:00', '21:00']);
      expect(alarmRepeatTimes('21:00', 180)).toEqual(['21:00']);
    });

    it('keeps one reminder when repeating is off or invalid', () => {
      expect(alarmRepeatTimes('09:00')).toEqual(['09:00']);
      expect(alarmRepeatTimes('09:00', 4)).toEqual(['09:00']);
    });
  });

  describe('alarmRepeatLabel', () => {
    it('formats whole-hour intervals clearly and keeps non-hour legacy intervals readable', () => {
      expect(alarmRepeatLabel(180)).toBe('Every 3 hours');
      expect(alarmRepeatLabel(60)).toBe('Every 1 hour');
      expect(alarmRepeatLabel(90)).toBe('Every 90 minutes');
      expect(alarmRepeatLabel(null)).toBeNull();
    });
  });

  it('wraps around midnight in both directions', () => {
    expect(shiftAlarmTime('23:30', 60)).toBe('00:30');
    expect(shiftAlarmTime('00:15', -30)).toBe('23:45');
  });

  it('converts 12-hour input to 24-hour HH:MM', () => {
    expect(setAlarmTime12h(12, 5, false)).toBe('00:05');
    expect(setAlarmTime12h(12, 37, true)).toBe('12:37');
    expect(setAlarmTime12h(7, 3, false)).toBe('07:03');
    expect(setAlarmTime12h(9, 59, true)).toBe('21:59');
  });
});

describe('sortDays', () => {
  it('orders Sunday first and drops duplicates', () => {
    expect(sortDays([3, 0, 3, 6])).toEqual([0, 3, 6]);
  });
});

describe('defaultAlarmDays', () => {
  it('mirrors the scheduled weekdays', () => {
    expect(defaultAlarmDays({ type: 'weekdays', days: [5, 1, 3] })).toEqual([1, 3, 5]);
  });

  it('uses every day for daily and counted habits', () => {
    expect(defaultAlarmDays({ type: 'daily' })).toEqual([0, 1, 2, 3, 4, 5, 6]);
    expect(defaultAlarmDays({ type: 'timesPerWeek', count: 3 })).toEqual([0, 1, 2, 3, 4, 5, 6]);
  });
});

describe('alarmDaysLabel', () => {
  it('names the common presets', () => {
    expect(alarmDaysLabel([0, 1, 2, 3, 4, 5, 6])).toBe('Every day');
    expect(alarmDaysLabel([1, 2, 3, 4, 5])).toBe('Weekdays');
    expect(alarmDaysLabel([0, 6])).toBe('Weekends');
    expect(alarmDaysLabel([])).toBe('No days');
  });

  it('lists the selected days in calendar order', () => {
    expect(alarmDaysLabel([3, 1])).toBe('Mon, Wed');
  });
});

describe('alarmSummary', () => {
  it('describes an alarm and the off state', () => {
    expect(alarmSummary(null)).toBe('No alarm');
    expect(alarmSummary(alarm({ times: ['07:30'], days: [1, 2, 3, 4, 5] }))).toBe('7:30 AM · Weekdays');
    expect(alarmSummary(alarm({ times: ['10:00', '14:00'] }))).toBe('10:00 AM, 2:00 PM · Every day');
    expect(alarmSummary(alarm({ times: ['09:00'], repeatIntervalMinutes: 180 }))).toBe(
      '9:00 AM · Every 3 hours · Every day'
    );
  });
});

describe('alarmFingerprint', () => {
  it('marks the off state and makes the tone part of the identity', () => {
    expect(alarmFingerprint(null)).toBe('-');
    expect(alarmFingerprint(alarm({ days: [1, 2], times: ['06:30'], sound: 'chime' }))).toBe('06:30/12/chime');
  });

  it('changes when only the tone changes, so a resync is always detectable', () => {
    const base = alarm({ days: [1], sound: 'classic' });
    expect(alarmFingerprint({ ...base, sound: 'pulse' })).not.toBe(alarmFingerprint(base));
  });

  it('falls back to the default tone for habits saved before tones existed', () => {
    expect(alarmFingerprint(alarm({ days: [1] }))).toBe(`07:00/1/${DEFAULT_ALARM_SOUND}`);
  });

  it('includes custom local sound URI in the fingerprint', () => {
    const withCustom = alarm({
      days: [1],
      sound: 'classic',
      customSound: { uri: 'file:///tmp/bell.mp3', name: 'bell.mp3' }
    });
    expect(alarmFingerprint(withCustom)).toBe('07:00/1/classic/file:///tmp/bell.mp3');
  });
});

describe('occursOn', () => {
  it('only matches scheduled weekdays', () => {
    const weekdays = alarm({ days: [1, 2, 3, 4, 5] });
    expect(occursOn(weekdays, 1)).toBe(true);
    expect(occursOn(weekdays, 0)).toBe(false);
  });
});

describe('nextAlarmDate', () => {
  it('returns a later time today when the alarm has not passed', () => {
    const now = new Date(2026, 2, 3, 6, 0, 0);
    expect(nextAlarmDate(alarm(), now)).toEqual(new Date(2026, 2, 3, 7, 0, 0));
  });

  it('rolls over to the next matching day', () => {
    const now = new Date(2026, 2, 2, 8, 0, 0);
    const monday = alarm({ days: [1] });
    expect(nextAlarmDate(monday, now)).toEqual(new Date(2026, 2, 9, 7, 0, 0));
  });

  it('skips the days the alarm is not set for', () => {
    const now = new Date(2026, 2, 6, 9, 0, 0);
    const weekend = alarm({ days: [6], times: ['08:00'] });
    expect(nextAlarmDate(weekend, now)).toEqual(new Date(2026, 2, 7, 8, 0, 0));
  });

  it('returns the next of multiple reminder times', () => {
    const now = new Date(2026, 2, 3, 11, 0, 0);
    expect(nextAlarmDate(alarm({ times: ['09:00', '12:00', '18:00'] }), now)).toEqual(
      new Date(2026, 2, 3, 12, 0, 0)
    );
  });

  it('returns the next interval reminder later today', () => {
    const now = new Date(2026, 2, 3, 10, 0, 0);
    expect(nextAlarmDate(alarm({ times: ['09:00'], repeatIntervalMinutes: 180 }), now)).toEqual(
      new Date(2026, 2, 3, 12, 0, 0)
    );
  });
});

describe('nextAlarmLabel', () => {
  it('uses relative wording for today and tomorrow', () => {
    expect(nextAlarmLabel(alarm(), new Date(2026, 2, 3, 6, 0, 0))).toBe('Today, 7:00 AM');
    expect(nextAlarmLabel(alarm(), new Date(2026, 2, 3, 8, 0, 0))).toBe('Tomorrow, 7:00 AM');
  });

  it('names the weekday further out and handles the off state', () => {
    const monday = alarm({ days: [1] });
    expect(nextAlarmLabel(monday, new Date(2026, 2, 3, 8, 0, 0))).toBe('Mon, 7:00 AM');
    expect(nextAlarmLabel(null)).toBe('No alarm');
  });
});

describe('normalizeAlarm', () => {
  it('accepts a well formed alarm and sorts its days', () => {
    expect(normalizeAlarm({ time: '06:30', days: [5, 1, 1] })).toEqual({
      times: ['06:30'],
      days: [1, 5],
      sound: DEFAULT_ALARM_SOUND
    });
  });

  it('normalizes and deduplicates multiple reminder times', () => {
    expect(normalizeAlarm({ times: ['14:00', '09:00', '14:00'], days: [1] })).toEqual({
      times: ['09:00', '14:00'],
      days: [1],
      sound: DEFAULT_ALARM_SOUND
    });
  });

  it('preserves a valid repeat interval and drops out-of-range values', () => {
    expect(normalizeAlarm({ time: '06:30', days: [1], repeatIntervalMinutes: 180 })?.repeatIntervalMinutes).toBe(180);
    expect(normalizeAlarm({ time: '06:30', days: [1], repeatIntervalMinutes: 721 })?.repeatIntervalMinutes).toBeUndefined();
  });

  it('keeps a chosen tone and repairs an unknown one', () => {
    expect(normalizeAlarm({ time: '06:30', days: [1], sound: 'chime' })?.sound).toBe('chime');
    expect(normalizeAlarm({ time: '06:30', days: [1], sound: 'thunder' })?.sound).toBe(DEFAULT_ALARM_SOUND);
    expect(normalizeAlarm({ time: '06:30', days: [1], sound: 7 })?.sound).toBe(DEFAULT_ALARM_SOUND);
  });

  it('preserves a valid custom local sound and drops invalid ones', () => {
    expect(
      normalizeAlarm({
        time: '06:30',
        days: [1],
        sound: 'chime',
        customSound: { uri: ' file:///tmp/tone.wav ', name: ' tone.wav ' }
      })?.customSound
    ).toEqual({ uri: 'file:///tmp/tone.wav', name: 'tone.wav' });

    expect(
      normalizeAlarm({
        time: '06:30',
        days: [1],
        customSound: { uri: '   ', name: 'empty' }
      })?.customSound
    ).toBeUndefined();

    expect(normalizeCustomAlarmSound({ uri: 'file:///a.mp3' })).toEqual({
      uri: 'file:///a.mp3',
      name: 'Local sound'
    });
    expect(normalizeCustomAlarmSound(null)).toBeNull();
  });

  it('rejects anything that could not fire', () => {
    expect(normalizeAlarm(null)).toBeNull();
    expect(normalizeAlarm({ time: '6:30', days: [1] })).toBeNull();
    expect(normalizeAlarm({ time: '06:30', days: [] })).toBeNull();
    expect(normalizeAlarm({ time: '06:30', days: [9] })).toBeNull();
    expect(normalizeAlarm({ time: '06:30' })).toBeNull();
    expect(normalizeAlarm('06:30')).toBeNull();
  });
});

describe('nextAlarmCountdownLabel', () => {
  it('formats minutes, hours, and days cleanly', () => {
    const now = new Date(2026, 11, 29, 10, 0, 0, 0); // Tuesday Dec 29, 2026 10:00
    expect(nextAlarmCountdownLabel(null, now)).toBeNull();
    expect(nextAlarmCountdownLabel(alarm({ times: ['10:01'] }), now)).toBe('Rings in 1 min');
    expect(nextAlarmCountdownLabel(alarm({ times: ['10:23'] }), now)).toBe('Rings in 23 min');
    expect(nextAlarmCountdownLabel(alarm({ times: ['16:00'] }), now)).toBe('Rings in 6 hr');
    expect(nextAlarmCountdownLabel(alarm({ times: ['16:15'] }), now)).toBe('Rings in 6 hr 15 min');
    expect(nextAlarmCountdownLabel(alarm({ times: ['10:00'], days: [3] }), now)).toBe('Rings in 1 day');
    expect(nextAlarmCountdownLabel(alarm({ times: ['12:00'], days: [3] }), now)).toBe('Rings in 1 day 2 hr');
    expect(nextAlarmCountdownLabel(alarm({ times: ['10:00'], days: [4] }), now)).toBe('Rings in 2 days');
  });
});
