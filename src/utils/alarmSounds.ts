import type { AlarmSoundId, CustomAlarmSound } from '../types';
import { DEFAULT_ALARM_SOUND, isAlarmSoundId } from '../types';

export interface AlarmSoundPreset {
  id: AlarmSoundId;
  label: string;
  hint: string;
  fileName: string;
}

export const ALARM_SOUNDS: readonly AlarmSoundPreset[] = [
  {
    id: 'classic',
    label: 'Classic',
    hint: 'Two crisp beeps, repeated',
    fileName: 'alarm_classic.wav'
  },
  {
    id: 'chime',
    label: 'Chime',
    hint: 'Three soft bell strikes',
    fileName: 'alarm_chime.wav'
  },
  {
    id: 'pulse',
    label: 'Pulse',
    hint: 'A slow, warm pulse',
    fileName: 'alarm_pulse.wav'
  },
  {
    id: 'sunrise',
    label: 'Sunrise',
    hint: 'A rising six-note arpeggio',
    fileName: 'alarm_sunrise.wav'
  }
];

export const ALARM_SYSTEM_CHANNEL_ID = 'habit-alarms';
export const ALARM_CHANNEL_PREFIX = `${ALARM_SYSTEM_CHANNEL_ID}-`;

export function alarmSound(id: AlarmSoundId | undefined): AlarmSoundPreset {
  const fallback = ALARM_SOUNDS.find((preset) => preset.id === DEFAULT_ALARM_SOUND) as AlarmSoundPreset;
  if (!isAlarmSoundId(id)) return fallback;
  return ALARM_SOUNDS.find((preset) => preset.id === id) ?? fallback;
}

export function alarmSoundLabel(id: AlarmSoundId | undefined): string {
  return alarmSound(id).label;
}

export function alarmSoundDisplayName(
  id: AlarmSoundId | undefined,
  customSound?: CustomAlarmSound | null
): string {
  if (customSound?.name) return customSound.name;
  return alarmSoundLabel(id);
}

export function alarmChannelId(id: AlarmSoundId | undefined): string {
  const preset = alarmSound(id);
  return `${ALARM_CHANNEL_PREFIX}${preset.id}`;
}

export function alarmSoundFileNames(): string[] {
  return ALARM_SOUNDS.map((preset) => preset.fileName);
}
