import type { Alarm, CustomAlarmSound, Frequency, Weekday } from '../types';
import { DEFAULT_ALARM_SOUND, isAlarmSoundId } from '../types';
import { WEEKDAY_SHORT } from './frequency';

export const DEFAULT_ALARM_TIME = '07:00';
export const ALARM_STEP_MINUTES = 1;

const TIME_PATTERN = /^([01]\d|2[0-3]):([0-5]\d)$/;
const ALL_DAYS: Weekday[] = [0, 1, 2, 3, 4, 5, 6];

export function parseAlarmTime(time: string): { hour: number; minute: number } {
  const match = TIME_PATTERN.exec(time);
  if (!match) return { hour: 7, minute: 0 };
  return { hour: Number(match[1]), minute: Number(match[2]) };
}

export function formatAlarmTime(time: string): string {
  const { hour, minute } = parseAlarmTime(time);
  const suffix = hour < 12 ? 'AM' : 'PM';
  const displayHour = hour % 12 === 0 ? 12 : hour % 12;
  return `${displayHour}:${`${minute}`.padStart(2, '0')} ${suffix}`;
}

export function shiftAlarmTime(time: string, deltaMinutes: number): string {
  const { hour, minute } = parseAlarmTime(time);
  const total = (((hour * 60 + minute + deltaMinutes) % 1440) + 1440) % 1440;
  return `${`${Math.floor(total / 60)}`.padStart(2, '0')}:${`${total % 60}`.padStart(2, '0')}`;
}

export function alarmRepeatTimes(time: string, intervalMinutes?: number | null): string[] {
  if (!intervalMinutes || !Number.isInteger(intervalMinutes) || intervalMinutes < 5 || intervalMinutes > 720) {
    return [time];
  }
  const { hour, minute } = parseAlarmTime(time);
  const start = hour * 60 + minute;
  const times = [time];
  for (let offset = intervalMinutes; start + offset < 24 * 60; offset += intervalMinutes) {
    times.push(shiftAlarmTime(time, offset));
  }
  return times;
}

export function alarmRepeatLabel(intervalMinutes?: number | null): string | null {
  if (!intervalMinutes) return null;
  if (intervalMinutes % 60 === 0) {
    const hours = intervalMinutes / 60;
    return `Every ${hours} ${hours === 1 ? 'hour' : 'hours'}`;
  }
  return `Every ${intervalMinutes} minutes`;
}

export function setAlarmTime12h(hour12: number, minute: number, isPm: boolean): string {
  const clampedHour12 = Math.max(1, Math.min(12, Math.trunc(hour12) || 12));
  const clampedMinute = Math.max(0, Math.min(59, Math.trunc(minute) || 0));
  const hour24 = (clampedHour12 % 12) + (isPm ? 12 : 0);
  return `${`${hour24}`.padStart(2, '0')}:${`${clampedMinute}`.padStart(2, '0')}`;
}

export function sortDays(days: readonly Weekday[]): Weekday[] {
  return ALL_DAYS.filter((day) => days.includes(day));
}

export function defaultAlarmDays(frequency: Frequency): Weekday[] {
  if (frequency.type === 'weekdays' && frequency.days.length > 0) return sortDays(frequency.days);
  return [...ALL_DAYS];
}

export function alarmDaysLabel(days: readonly Weekday[]): string {
  const sorted = sortDays(days);
  if (sorted.length === 0) return 'No days';
  if (sorted.length === 7) return 'Every day';
  if (sorted.length === 5 && sorted.every((day) => day >= 1 && day <= 5)) return 'Weekdays';
  if (sorted.length === 2 && sorted[0] === 0 && sorted[1] === 6) return 'Weekends';
  return sorted.map((day) => WEEKDAY_SHORT[day]).join(', ');
}

export function alarmSummary(alarm: Alarm | null): string {
  if (!alarm) return 'No alarm';
  const repeatLabel = alarmRepeatLabel(alarm.repeatIntervalMinutes);
  const repeat = repeatLabel ? ` · ${repeatLabel}` : '';
  return `${alarm.times.map(formatAlarmTime).join(', ')}${repeat} · ${alarmDaysLabel(alarm.days)}`;
}

export function alarmNotificationBody(notes: string): string {
  const trimmed = notes.trim();
  return trimmed.length > 0 ? trimmed.slice(0, 140) : 'A small step now keeps the streak alive.';
}

export function alarmFingerprint(alarm: Alarm | null): string {
  if (!alarm) return '-';
  const repeat = alarm.repeatIntervalMinutes ? `/${alarm.repeatIntervalMinutes}` : '';
  const base = `${alarm.times.join(',')}/${alarm.days.join('')}/${alarm.sound ?? DEFAULT_ALARM_SOUND}${repeat}`;
  return alarm.customSound?.uri ? `${base}/${alarm.customSound.uri}` : base;
}

export function occursOn(alarm: Alarm, weekday: Weekday): boolean {
  return alarm.days.includes(weekday);
}

export function nextAlarmDate(alarm: Alarm, now: Date = new Date()): Date | null {
  for (let offset = 0; offset <= 7; offset += 1) {
    const times = [...new Set(alarm.times.flatMap((time) => alarmRepeatTimes(time, alarm.repeatIntervalMinutes)))].sort();
    for (const time of times) {
      const { hour, minute } = parseAlarmTime(time);
      const candidate = new Date(now.getFullYear(), now.getMonth(), now.getDate() + offset, hour, minute, 0, 0);
      if (candidate.getTime() <= now.getTime()) continue;
      if (!occursOn(alarm, candidate.getDay() as Weekday)) continue;
      return candidate;
    }
  }
  return null;
}

export function nextAlarmLabel(alarm: Alarm | null, now: Date = new Date()): string {
  if (!alarm) return 'No alarm';
  const next = nextAlarmDate(alarm, now);
  if (!next) return 'No alarm';

  const midnight = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const target = new Date(next.getFullYear(), next.getMonth(), next.getDate());
  const distance = Math.round((target.getTime() - midnight.getTime()) / 86400000);
  const time = formatAlarmTime(
    `${`${next.getHours()}`.padStart(2, '0')}:${`${next.getMinutes()}`.padStart(2, '0')}`
  );

  if (distance === 0) return `Today, ${time}`;
  if (distance === 1) return `Tomorrow, ${time}`;
  return `${WEEKDAY_SHORT[next.getDay() as Weekday]}, ${time}`;
}

export function nextAlarmCountdownLabel(alarm: Alarm | null, now: Date = new Date()): string | null {
  if (!alarm) return null;
  const next = nextAlarmDate(alarm, now);
  if (!next) return null;

  const diffMs = next.getTime() - now.getTime();
  if (diffMs <= 0) return null;

  const totalMinutes = Math.ceil(diffMs / 60000);
  if (totalMinutes <= 1) return 'Rings in 1 min';
  if (totalMinutes < 60) return `Rings in ${totalMinutes} min`;

  const totalHours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  if (totalHours < 24) {
    return minutes > 0
      ? `Rings in ${totalHours} hr ${minutes} min`
      : `Rings in ${totalHours} hr`;
  }

  const days = Math.floor(totalHours / 24);
  const hours = totalHours % 24;
  const dayLabel = days === 1 ? '1 day' : `${days} days`;
  return hours > 0 ? `Rings in ${dayLabel} ${hours} hr` : `Rings in ${dayLabel}`;
}

function isWeekday(value: unknown): value is Weekday {
  return typeof value === 'number' && Number.isInteger(value) && value >= 0 && value <= 6;
}

export function normalizeCustomAlarmSound(value: unknown): CustomAlarmSound | null {
  if (!value || typeof value !== 'object') return null;
  const candidate = value as { uri?: unknown; name?: unknown };
  if (typeof candidate.uri !== 'string' || candidate.uri.trim().length === 0) return null;
  const name =
    typeof candidate.name === 'string' && candidate.name.trim().length > 0
      ? candidate.name.trim()
      : 'Local sound';
  return { uri: candidate.uri.trim(), name };
}

export function normalizeAlarm(value: unknown): Alarm | null {
  if (!value || typeof value !== 'object') return null;
  const candidate = value as {
    time?: unknown;
    times?: unknown;
    days?: unknown;
    repeatIntervalMinutes?: unknown;
    sound?: unknown;
    customSound?: unknown;
  };
  const rawTimes = Array.isArray(candidate.times)
    ? candidate.times
    : typeof candidate.time === 'string'
      ? [candidate.time]
      : [];
  const times = [...new Set(rawTimes.filter((time): time is string => typeof time === 'string' && TIME_PATTERN.test(time)))].sort();
  if (times.length === 0) return null;
  if (!Array.isArray(candidate.days)) return null;
  const days = sortDays(candidate.days.filter(isWeekday));
  if (days.length === 0) return null;
  const sound = isAlarmSoundId(candidate.sound) ? candidate.sound : DEFAULT_ALARM_SOUND;
  const repeatIntervalMinutes = typeof candidate.repeatIntervalMinutes === 'number'
    && Number.isInteger(candidate.repeatIntervalMinutes)
    && candidate.repeatIntervalMinutes >= 5
    && candidate.repeatIntervalMinutes <= 720
    ? candidate.repeatIntervalMinutes
    : null;
  const customSound = normalizeCustomAlarmSound(candidate.customSound);
  return {
    times,
    days,
    sound,
    ...(repeatIntervalMinutes ? { repeatIntervalMinutes } : {}),
    ...(customSound ? { customSound } : {})
  };
}
