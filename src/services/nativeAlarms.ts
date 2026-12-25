import { requireNativeModule } from 'expo-modules-core';
import { Platform } from 'react-native';

export interface NativeAlarmRecord {
  identifier: string;
  habitId: string;
  title: string;
  weekday: number;
  time: string;
  sound: string;
}

interface HabitlyAlarmModule {
  isAvailable: () => boolean;
  getAuthorizationStatus: () => boolean | Promise<boolean>;
  requestAuthorization: () => Promise<boolean | NativeAlarmResult>;
  syncAlarms: (serializedAlarms: string) => Promise<boolean | NativeAlarmResult>;
  cancelAll: () => unknown | Promise<unknown>;
  getScheduledAlarmCount: () => number | Promise<number>;
  isFullScreenIntentAllowed?: () => boolean;
  openFullScreenIntentSettings?: () => void;
  dismissAlarm?: (identifier: string) => void | Promise<NativeAlarmResult>;
  snoozeAlarm?: (identifier: string, minutes: number) => void;
  clearAlarmWindowFlags?: () => void;
};

let moduleLoaded = false;
let nativeModule: HabitlyAlarmModule | null = null;

function getNativeModule(): HabitlyAlarmModule | null {
  if (Platform.OS === 'web') return null;
  if (moduleLoaded) return nativeModule;
  moduleLoaded = true;
  try {
    nativeModule = requireNativeModule<HabitlyAlarmModule>('HabitlyAlarm');
  } catch {
    nativeModule = null;
  }
  return nativeModule;
}

interface NativeAlarmResult {
  status?: string;
  authorized?: boolean;
  scheduled?: number;
  error?: string;
}

export function nativeAlarmsAvailable(): boolean {
  return getNativeModule()?.isAvailable() ?? false;
}

export async function nativeAlarmAuthorizationGranted(): Promise<boolean | null> {
  const module = getNativeModule();
  if (!module || !module.isAvailable() || Platform.OS !== 'ios') return null;
  try {
    return await module.getAuthorizationStatus();
  } catch (error) {
    console.warn('Unable to read AlarmKit authorization:', error);
    return null;
  }
}

export async function requestNativeAlarmAuthorization(): Promise<boolean> {
  const module = getNativeModule();
  if (!module || !module.isAvailable() || Platform.OS !== 'ios') return false;
  try {
    const result = await module.requestAuthorization();
    if (typeof result === 'boolean') return result;
    if (result.error) console.warn('AlarmKit authorization failed:', result.error);
    return result.authorized === true;
  } catch (error) {
    console.warn('AlarmKit authorization failed:', error);
    return false;
  }
}

export async function syncNativeAlarms(alarms: NativeAlarmRecord[]): Promise<boolean | null> {
  const module = getNativeModule();
  if (!module || !module.isAvailable()) return null;
  try {
    const result = await module.syncAlarms(JSON.stringify(alarms));
    if (typeof result === 'boolean') return result;
    if (result.status === 'success') return true;
    if (result.status === 'unauthorized' || result.status === 'unsupported') return false;
    console.warn('Native alarm scheduling failed:', result.error ?? result.status ?? 'unknown error');
    return false;
  } catch (error) {
    console.warn('Native alarm scheduling failed:', error);
    return false;
  }
}

export async function cancelNativeAlarms(): Promise<void> {
  const module = getNativeModule();
  if (!module) return;
  try {
    const result = await module.cancelAll();
    if (result && typeof result === 'object' && 'status' in result && result.status === 'error') {
      console.warn('Unable to cancel native alarms:', 'error' in result ? result.error : 'unknown error');
    }
  } catch (error) {
    console.warn('Unable to cancel native alarms:', error);
  }
}

export async function nativeScheduledAlarmCount(): Promise<number | null> {
  const module = getNativeModule();
  if (!module || !module.isAvailable()) return null;
  try {
    const count = await module.getScheduledAlarmCount();
    if (Number.isInteger(count) && count >= 0) return count;
    console.warn('Unable to count native alarms: invalid count returned');
    return null;
  } catch (error) {
    console.warn('Unable to count native alarms:', error);
    return null;
  }
}

export function fullScreenAlarmAllowed(): boolean | null {
  if (Platform.OS !== 'android') return null;
  return getNativeModule()?.isFullScreenIntentAllowed?.() ?? null;
}

export function openFullScreenAlarmSettings(): void {
  getNativeModule()?.openFullScreenIntentSettings?.();
}

export function dismissNativeAlarm(identifier: string): void {
  const module = getNativeModule();
  module?.clearAlarmWindowFlags?.();
  const result = module?.dismissAlarm?.(identifier);
  if (result && typeof result !== 'boolean') {
    void Promise.resolve(result).then((response) => {
      if (response?.status === 'error') {
        console.warn('Unable to stop ringing alarm:', response.error ?? 'unknown error');
      }
    }).catch((error: unknown) => console.warn('Unable to stop ringing alarm:', error));
  }
}

export function snoozeNativeAlarm(identifier: string, minutes = 10): void {
  const module = getNativeModule();
  module?.snoozeAlarm?.(identifier, minutes);
  module?.clearAlarmWindowFlags?.();
}
