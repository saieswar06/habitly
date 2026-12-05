import type { AudioPlayer } from 'expo-audio';
import type { AlarmSoundId, CustomAlarmSound } from '../types';

type AudioModule = typeof import('expo-audio');
type DocumentPickerModule = typeof import('expo-document-picker');

let audioPromise: Promise<AudioModule | null> | null = null;
let pickerPromise: Promise<DocumentPickerModule | null> | null = null;
let activePlayer: AudioPlayer | null = null;
let activeSubscription: { remove: () => void } | null = null;
let activeFinishCallback: (() => void) | null = null;

function loadAudio(): Promise<AudioModule | null> {
  if (!audioPromise) {
    audioPromise = import('expo-audio').catch(() => null);
  }
  return audioPromise;
}

function loadPicker(): Promise<DocumentPickerModule | null> {
  if (!pickerPromise) {
    pickerPromise = import('expo-document-picker').catch(() => null);
  }
  return pickerPromise;
}

function bundledAsset(id: AlarmSoundId): number | null {
  switch (id) {
    case 'classic':
      return require('../../assets/sounds/alarm_classic.wav') as number;
    case 'chime':
      return require('../../assets/sounds/alarm_chime.wav') as number;
    case 'pulse':
      return require('../../assets/sounds/alarm_pulse.wav') as number;
    case 'sunrise':
      return require('../../assets/sounds/alarm_sunrise.wav') as number;
    default:
      return null;
  }
}

export function canPreviewSoundInApp(
  _soundId: AlarmSoundId,
  _customSound?: CustomAlarmSound | null
): boolean {
  return true;
}

export function stopAlarmSound(): void {
  activeSubscription?.remove();
  activeSubscription = null;
  const player = activePlayer;
  activePlayer = null;
  if (player) {
    try {
      player.pause();
      player.remove();
    } catch {
      // Ignore cleanup errors from an already-released player.
    }
  }
  const onFinish = activeFinishCallback;
  activeFinishCallback = null;
  onFinish?.();
}

export async function playAlarmSound(
  soundId: AlarmSoundId,
  customSound?: CustomAlarmSound | null,
  onFinish?: () => void
): Promise<boolean> {
  stopAlarmSound();

  const source = customSound?.uri ? { uri: customSound.uri } : bundledAsset(soundId);
  if (!source) return false;

  const audio = await loadAudio();
  if (!audio) return false;

  try {
    await audio.setAudioModeAsync({ playsInSilentMode: true });
    const player = audio.createAudioPlayer(source);
    activePlayer = player;
    activeFinishCallback = onFinish ?? null;
    activeSubscription = player.addListener('playbackStatusUpdate', (status) => {
      if (status.didJustFinish) {
        stopAlarmSound();
      }
    });
    player.play();
    return true;
  } catch {
    stopAlarmSound();
    return false;
  }
}

export async function pickLocalAlarmSound(): Promise<CustomAlarmSound | null> {
  const picker = await loadPicker();
  if (!picker) return null;

  try {
    const result = await picker.getDocumentAsync({
      type: ['audio/*'],
      copyToCacheDirectory: true,
      multiple: false
    });
    if (result.canceled || result.assets.length === 0) return null;
    const asset = result.assets[0];
    if (!asset.uri) return null;
    const name = asset.name?.trim() || 'Local sound';
    return { uri: asset.uri, name };
  } catch {
    return null;
  }
}
