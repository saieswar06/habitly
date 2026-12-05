/// <reference types="node" />
import { readFileSync } from 'node:fs';
import { basename } from 'node:path';
import { describe, expect, it } from 'vitest';
import type { AlarmSoundId } from '../types';
import { ALARM_SOUND_IDS, DEFAULT_ALARM_SOUND } from '../types';
import type { AlarmSoundPreset } from './alarmSounds';
import {
  ALARM_SOUNDS,
  ALARM_SYSTEM_CHANNEL_ID,
  alarmChannelId,
  alarmSound,
  alarmSoundDisplayName,
  alarmSoundFileNames,
  alarmSoundLabel
} from './alarmSounds';

const SOUND_DIR = new URL('../../assets/sounds/', import.meta.url);
const CONFIG_URL = new URL('../../app.json', import.meta.url);

const MAX_SOUND_SECONDS = 30;
const SAMPLE_RATE = 22050;
const ANDROID_RESOURCE_NAME = /^[a-z][a-z0-9_]*$/;

interface WavInfo {
  sampleRate: number;
  channels: number;
  bitsPerSample: number;
  seconds: number;
  peak: number;
}

function readWav(fileName: string): WavInfo {
  const buffer = readFileSync(new URL(fileName, SOUND_DIR));

  expect(buffer.toString('ascii', 0, 4)).toBe('RIFF');
  expect(buffer.toString('ascii', 8, 12)).toBe('WAVE');
  expect(buffer.toString('ascii', 12, 16)).toBe('fmt ');
  expect(buffer.toString('ascii', 36, 40)).toBe('data');

  const channels = buffer.readUInt16LE(22);
  const sampleRate = buffer.readUInt32LE(24);
  const bitsPerSample = buffer.readUInt16LE(34);
  const dataBytes = buffer.readUInt32LE(40);
  const bytesPerSample = bitsPerSample / 8;

  let peak = 0;
  for (let offset = 44; offset + 1 < 44 + dataBytes; offset += 2) {
    peak = Math.max(peak, Math.abs(buffer.readInt16LE(offset)) / 32768);
  }

  return {
    sampleRate,
    channels,
    bitsPerSample,
    seconds: dataBytes / (sampleRate * channels * bytesPerSample),
    peak
  };
}

type NotificationsPlugin = [string, { sounds?: string[]; defaultChannel?: string }];

function notificationsPlugin(): NotificationsPlugin | undefined {
  const config = JSON.parse(readFileSync(CONFIG_URL, 'utf8')) as { expo?: { plugins?: unknown[] } };
  return (config.expo?.plugins ?? []).find(
    (plugin): plugin is NotificationsPlugin => Array.isArray(plugin) && plugin[0] === 'expo-notifications'
  );
}

const bundled: AlarmSoundPreset[] = [...ALARM_SOUNDS];

describe('alarm sound presets', () => {
  it('offers every sound id exactly once, in picker order', () => {
    expect(ALARM_SOUNDS.map((preset) => preset.id)).toEqual([...ALARM_SOUND_IDS]);
  });

  it('describes each tone for the picker', () => {
    for (const preset of ALARM_SOUNDS) {
      expect(preset.label.length).toBeGreaterThan(0);
      expect(preset.hint.length).toBeGreaterThan(0);
    }
    expect(alarmSoundLabel('chime')).toBe('Chime');
    expect(alarmSoundLabel(undefined)).toBe(alarmSoundLabel(DEFAULT_ALARM_SOUND));
    expect(alarmSoundDisplayName('chime', { uri: 'file:///a.mp3', name: 'Morning Bell.mp3' })).toBe(
      'Morning Bell.mp3'
    );
    expect(alarmSoundDisplayName('chime', null)).toBe('Chime');
  });

  it('ships a bundled WAV file for every built-in preset', () => {
    expect(bundled.map((preset) => preset.id)).toEqual([...ALARM_SOUND_IDS]);
    expect(bundled).toHaveLength(ALARM_SOUND_IDS.length);
  });

  it('names the shipped files after Android res/raw rules', () => {
    const names = bundled.map((preset) => basename(preset.fileName, '.wav'));
    expect(new Set(names).size).toBe(names.length);
    for (const name of names) expect(name).toMatch(ANDROID_RESOURCE_NAME);
  });

  it('resolves unknown or missing ids to the default preset', () => {
    expect(alarmSound(undefined).id).toBe(DEFAULT_ALARM_SOUND);
    expect(alarmSound('thunder' as AlarmSoundId).id).toBe(DEFAULT_ALARM_SOUND);
    expect(alarmSoundFileNames()).toEqual(bundled.map((preset) => preset.fileName));
  });

  it('keeps one Android channel per tone', () => {
    const channels = ALARM_SOUND_IDS.map((id) => alarmChannelId(id));
    expect(new Set(channels).size).toBe(channels.length);
    expect(alarmChannelId('chime')).toBe(`${ALARM_SYSTEM_CHANNEL_ID}-chime`);
    expect(alarmChannelId(undefined)).toBe(alarmChannelId(DEFAULT_ALARM_SOUND));
  });
});

describe('bundled tones', () => {
  for (const preset of bundled) {
    it(`ships ${preset.fileName} as a playable notification sound`, () => {
      const wav = readWav(preset.fileName);

      expect(wav.sampleRate).toBe(SAMPLE_RATE);
      expect(wav.channels).toBe(1);
      expect(wav.bitsPerSample).toBe(16);
      expect(wav.seconds).toBeGreaterThan(1);
      expect(wav.seconds).toBeLessThanOrEqual(MAX_SOUND_SECONDS);
      expect(wav.peak).toBeGreaterThan(0.5);
      expect(wav.peak).toBeLessThanOrEqual(1);
    });
  }
});

describe('notifications plugin', () => {
  it('registers every bundled tone so Android copies it into res/raw', () => {
    const plugin = notificationsPlugin();
    expect(plugin).toBeDefined();
    if (!plugin) return;

    const registered = (plugin[1].sounds ?? []).map((path) => basename(path));
    expect(registered.sort()).toEqual(alarmSoundFileNames().sort());
  });

  it('points the default channel at the shared alarm channel', () => {
    const plugin = notificationsPlugin();
    expect(plugin?.[1].defaultChannel).toBe(ALARM_SYSTEM_CHANNEL_ID);
  });
});
