import { Linking, Platform } from 'react-native';
import { DEFAULT_ALARM_SOUND, type Alarm, type AlarmSoundId, type Habit } from '../types';
import { alarmFingerprint, alarmNotificationBody, alarmRepeatTimes, occursOn, parseAlarmTime } from '../utils/alarm';
import {
  cancelNativeAlarms,
  fullScreenAlarmAllowed,
  nativeAlarmAuthorizationGranted,
  nativeAlarmsAvailable,
  nativeScheduledAlarmCount,
  openFullScreenAlarmSettings,
  requestNativeAlarmAuthorization,
  syncNativeAlarms
} from './nativeAlarms';
import {
  ALARM_SOUNDS,
  ALARM_SYSTEM_CHANNEL_ID,
  alarmChannelId,
  alarmSound,
  type AlarmSoundPreset
} from '../utils/alarmSounds';

type NotificationsModule = typeof import('expo-notifications');

export { ALARM_SYSTEM_CHANNEL_ID as ALARM_CHANNEL_ID };
export const ALARM_CATEGORY_ID = 'habitly-alarm';
export const ALARM_ACTION_DONE = 'habitly-mark-done';
export const MAX_ALARM_TRIGGERS = 60;

const ALARM_ID_PREFIX = 'habitly:alarm:';
const LEGACY_TEST_ID = 'habitly:test';

// Every preset ships a WAV the plugin copies into res/raw on Android and into the app bundle on iOS.
function soundFor(id: AlarmSoundId | undefined): string {
  return alarmSound(id).fileName;
}

export interface AlarmPermissionState {
  supported: boolean;
  granted: boolean;
  canAskAgain: boolean;
  exactAlarmGranted: boolean;
  platformAlarmGranted: boolean;
}

const unsupported: AlarmPermissionState = {
  supported: false,
  granted: false,
  canAskAgain: false,
  exactAlarmGranted: false,
  platformAlarmGranted: false
};

let modulePromise: Promise<NotificationsModule | null> | null = null;

function loadModule(): Promise<NotificationsModule | null> {
  if (Platform.OS === 'web') return Promise.resolve(null);
  if (!modulePromise) {
    modulePromise = import('expo-notifications').catch(() => null);
  }
  return modulePromise;
}

function needsExactAlarmAccess(): boolean {
  return Platform.OS === 'android' && typeof Platform.Version === 'number' && Platform.Version >= 31;
}

export function alarmsSupported(): boolean {
  return Platform.OS !== 'web';
}

export function alarmId(habitId: string, weekday: number, time?: string): string {
  const suffix = time ? `:${time.replace(':', '')}` : '';
  return `${ALARM_ID_PREFIX}${habitId}:${weekday}${suffix}`;
}

export function parseAlarmId(identifier: string): { habitId: string; weekday: number; time?: string } | null {
  if (!identifier.startsWith(ALARM_ID_PREFIX)) return null;
  const parts = identifier.slice(ALARM_ID_PREFIX.length).split(':');
  if (parts.length !== 2 && parts.length !== 3) return null;
  const [habitId, rawWeekday, rawTime] = parts;
  if (habitId.length === 0) return null;
  const parsed = Number(rawWeekday);
  if (!Number.isInteger(parsed) || parsed < 0 || parsed > 6) return null;
  if (rawTime !== undefined) {
    if (!/^[0-2]\d[0-5]\d$/.test(rawTime)) return null;
    const time = `${rawTime.slice(0, 2)}:${rawTime.slice(2)}`;
    if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(time)) return null;
    return { habitId, weekday: parsed, time };
  }
  return { habitId, weekday: parsed };
}

export function habitIdFromResponseData(data: unknown): string | null {
  if (!data || typeof data !== 'object') return null;
  const habitId = (data as { habitId?: unknown }).habitId;
  return typeof habitId === 'string' && habitId.length > 0 ? habitId : null;
}

export async function configureAlarms(): Promise<void> {
  const notifications = await loadModule();
  if (!notifications) return;

  notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: true,
      shouldSetBadge: false
    })
  });

  try {
    await notifications.setNotificationCategoryAsync(ALARM_CATEGORY_ID, [
      { identifier: ALARM_ACTION_DONE, buttonTitle: 'Mark done' }
    ]);
  } catch {
    // Category actions are a bonus: the alarm still fires without the quick action.
  }

  await ensureChannels(notifications);
  await notifications.cancelScheduledNotificationAsync(LEGACY_TEST_ID).catch(() => undefined);
}

async function ensureChannels(notifications: NotificationsModule): Promise<void> {
  if (Platform.OS !== 'android') return;
  await Promise.all(ALARM_SOUNDS.map((preset) => ensureChannel(notifications, preset)));
}

async function ensureChannel(notifications: NotificationsModule, preset: AlarmSoundPreset): Promise<void> {
  if (Platform.OS !== 'android') return;

  try {
    await notifications.setNotificationChannelAsync(alarmChannelId(preset.id), {
      name: `Alarm · ${preset.label}`,
      description: `Habit alarms ringing with the ${preset.label} tone`,
      importance: notifications.AndroidImportance.MAX,
      sound: preset.fileName,
      bypassDnd: true,
      enableVibrate: true,
      vibrationPattern: [0, 300, 200, 300],
      enableLights: true,
      lightColor: '#2677B7',
      showBadge: true,
      lockscreenVisibility: notifications.AndroidNotificationVisibility.PUBLIC,
      audioAttributes: {
        usage: notifications.AndroidAudioUsage.ALARM,
        contentType: notifications.AndroidAudioContentType.SONIFICATION
      }
    });
  } catch {
    // A failing channel must never block scheduling: the default channel still works.
  }
}

export async function getAlarmPermission(): Promise<AlarmPermissionState> {
  const notifications = await loadModule();
  if (!notifications) return unsupported;
  try {
    const status = await notifications.getPermissionsAsync();
    const exactAlarmGranted = needsExactAlarmAccess()
      ? (await notifications.getExactAlarmPermissionsAsync().catch(() => ({ granted: false }))).granted
      : true;
    const platformAlarmGranted =
      Platform.OS === 'ios' && nativeAlarmsAvailable()
        ? (await nativeAlarmAuthorizationGranted()) === true
        : false;
    return {
      supported: true,
      granted: status.granted,
      canAskAgain: status.canAskAgain,
      exactAlarmGranted,
      platformAlarmGranted
    };
  } catch {
    return unsupported;
  }
}

export async function requestAlarmPermission(): Promise<AlarmPermissionState> {
  const notifications = await loadModule();
  if (!notifications) return unsupported;
  try {
    const status = await notifications.requestPermissionsAsync({
      ios: { allowAlert: true, allowSound: true, allowBadge: false }
    });
    const platformAlarmGranted =
      Platform.OS === 'ios' && nativeAlarmsAvailable()
        ? await requestNativeAlarmAuthorization()
        : false;
    let exactAlarmGranted = true;
    if (status.granted && needsExactAlarmAccess()) {
      try {
        const current = await notifications.getExactAlarmPermissionsAsync();
        const exactStatus = current.granted
          ? current
          : await notifications.requestExactAlarmPermissionsAsync();
        exactAlarmGranted = exactStatus.granted;
      } catch {
        exactAlarmGranted = false;
      }
    }
    return {
      supported: true,
      granted: status.granted,
      canAskAgain: status.canAskAgain,
      exactAlarmGranted,
      platformAlarmGranted
    };
  } catch {
    return unsupported;
  }
}

export interface AlarmSetupItem {
  id: 'notifications' | 'alarms' | 'fullScreen';
  title: string;
  description: string;
  actionLabel: string;
}

export async function getAlarmSetup(): Promise<AlarmSetupItem[]> {
  const items: AlarmSetupItem[] = [];
  const permission = await getAlarmPermission();

  if (!permission.supported) return items;

  if (!permission.granted) {
    items.push({
      id: 'notifications',
      title: permission.canAskAgain ? 'Allow notifications' : 'Notifications are blocked',
      description: permission.canAskAgain
        ? 'Habitly needs notification access to ring alarms.'
        : 'Notifications were denied earlier, so alarms cannot ring until they are re-enabled.',
      actionLabel: permission.canAskAgain ? 'Allow notifications' : 'Open settings'
    });
  }

  if (needsExactAlarmAccess()) {
    if (!permission.exactAlarmGranted) {
      items.push({
        id: 'alarms',
        title: 'Allow exact alarms',
        description: 'Needed for reminders to ring at the time you chose, including while the phone is locked.',
        actionLabel: 'Allow'
      });
    }
  }

  if (Platform.OS === 'android' && typeof Platform.Version === 'number' && Platform.Version >= 34) {
    if (fullScreenAlarmAllowed() === false) {
      items.push({
        id: 'fullScreen',
        title: 'Allow full-screen alarm screen',
        description: 'Lets Android show the ringing habit screen over the lock screen when allowed by your device.',
        actionLabel: 'Allow'
      });
    }
  }

  if (Platform.OS === 'ios' && nativeAlarmsAvailable()) {
    const authorized = await nativeAlarmAuthorizationGranted();
    if (authorized === false) {
      items.push({
        id: 'alarms',
        title: 'Allow Habitly alarms',
        description: 'Authorize AlarmKit so iPhone can show its system alarm screen and ring for your habits.',
        actionLabel: 'Allow'
      });
    }
  }

  return items;
}

export async function openAlarmSystemSettings(target: 'notifications' | 'alarms' | 'fullScreen'): Promise<void> {
  if (target === 'notifications') {
    await Linking.openSettings().catch(() => undefined);
    return;
  }

  if (target === 'fullScreen') {
    openFullScreenAlarmSettings();
    return;
  }

  if (Platform.OS === 'ios' && nativeAlarmsAvailable()) {
    await requestNativeAlarmAuthorization();
    return;
  }

  const notifications = await loadModule();
  if (notifications) {
    try {
      await notifications.requestExactAlarmPermissionsAsync();
      return;
    } catch {
      // Fall through to the generic app settings page.
    }
  }

  await Linking.openSettings().catch(() => undefined);
}
function alarmContent(
  habit: Habit,
  alarm: Alarm
): { title: string; body: string; data: Record<string, unknown> } {
  return {
    title: habit.name,
    body: alarmNotificationBody(habit.notes),
    data: { habitId: habit.id, alarm: alarmFingerprint(alarm) }
  };
}

interface PlannedTrigger {
  identifier: string;
  habit: Habit;
  alarm: Alarm;
  weekday: number;
  time: string;
}

function plannedTriggers(habits: Habit[]): PlannedTrigger[] {
  const base: PlannedTrigger[] = [];
  const repeats: PlannedTrigger[] = [];

  for (const habit of habits) {
    if (habit.archivedAt !== null) continue;
    const alarm = habit.alarm;
    if (!alarm) continue;
    for (const weekday of alarm.days) {
      if (!occursOn(alarm, weekday)) continue;
      const baseTimes = [...new Set(alarm.times)].sort();
      const repeatedTimes = [...new Set(alarm.times.flatMap((time) => alarmRepeatTimes(time, alarm.repeatIntervalMinutes)))].sort();
      for (const time of baseTimes) {
        base.push({ identifier: alarmId(habit.id, weekday, time), habit, alarm, weekday, time });
      }
      for (const time of repeatedTimes) {
        if (baseTimes.includes(time)) continue;
        repeats.push({ identifier: alarmId(habit.id, weekday, time), habit, alarm, weekday, time });
      }
    }
  }

  const unique = new Map<string, PlannedTrigger>();
  for (const entry of [...base, ...repeats]) {
    if (!unique.has(entry.identifier)) unique.set(entry.identifier, entry);
    if (unique.size >= MAX_ALARM_TRIGGERS) break;
  }
  return [...unique.values()];
}

interface ScheduledRequest {
  identifier: string;
  fingerprint: string | null;
}

async function scheduledRequests(notifications: NotificationsModule): Promise<ScheduledRequest[]> {
  try {
    const requests = await notifications.getAllScheduledNotificationsAsync();
    return requests.map((request) => {
      const fingerprint: unknown = request.content.data?.alarm;
      return {
        identifier: request.identifier,
        fingerprint: typeof fingerprint === 'string' ? fingerprint : null
      };
    });
  } catch {
    return [];
  }
}

async function scheduledIdentifiers(notifications: NotificationsModule): Promise<string[]> {
  return (await scheduledRequests(notifications)).map((request) => request.identifier);
}

async function scheduleAlarm(
  notifications: NotificationsModule,
  habit: Habit,
  alarm: Alarm,
  weekday: number,
  time: string
): Promise<void> {
  const { hour, minute } = parseAlarmTime(time);
  const content = alarmContent(habit, alarm);

  await notifications.scheduleNotificationAsync({
    identifier: alarmId(habit.id, weekday, time),
    content: {
      title: content.title,
      body: content.body,
      data: content.data,
      sound: soundFor(alarm.sound),
      categoryIdentifier: ALARM_CATEGORY_ID,
      interruptionLevel: 'timeSensitive'
    },
    trigger: {
      type: notifications.SchedulableTriggerInputTypes.WEEKLY,
      weekday: weekday + 1,
      hour,
      minute,
      channelId: alarmChannelId(alarm.sound),
      delivery: 'alarmClock'
    }
  });
}

export async function syncHabitAlarms(habits: Habit[]): Promise<number> {
  const notifications = await loadModule();
  if (!notifications) return 0;

  const permission = await getAlarmPermission();
  const allPlanned = plannedTriggers(habits);
  const nativePlanned = Platform.OS === 'ios' || permission.granted ? allPlanned : [];
  const nativeScheduled = await syncNativeAlarms(
    nativePlanned.map(({ identifier, habit, weekday, time }) => ({
      identifier,
      habitId: habit.id,
      title: habit.name,
      weekday,
      time,
      sound: habit.alarm?.sound ?? DEFAULT_ALARM_SOUND
    }))
  );
  if (nativeScheduled === true) {
    const ours = (await scheduledIdentifiers(notifications)).filter((identifier) =>
      identifier.startsWith(ALARM_ID_PREFIX)
    );
    await Promise.all(
      ours.map((identifier) => notifications.cancelScheduledNotificationAsync(identifier).catch(() => undefined))
    );
    return nativePlanned.length;
  }

  const planned = permission.granted ? allPlanned : [];
  const desired = new Map(planned.map((entry) => [entry.identifier, alarmFingerprint(entry.alarm)]));

  const ours = (await scheduledRequests(notifications)).filter((request) =>
    request.identifier.startsWith(ALARM_ID_PREFIX)
  );
  const current = new Map(ours.map((request) => [request.identifier, request.fingerprint]));

  const stale = ours.filter((request) => !desired.has(request.identifier));
  const missing = planned.filter((entry) => !current.has(entry.identifier));
  const changed = planned.filter(
    (entry) => current.has(entry.identifier) && desired.get(entry.identifier) !== current.get(entry.identifier)
  );

  await Promise.all(
    stale.map((request) => notifications.cancelScheduledNotificationAsync(request.identifier).catch(() => undefined))
  );

  await Promise.all(
    [...missing, ...changed].map((entry) =>
      scheduleAlarm(notifications, entry.habit, entry.alarm, entry.weekday, entry.time).catch(() => undefined)
    )
  );

  return planned.length;
}

export async function clearHabitAlarms(): Promise<void> {
  await cancelNativeAlarms();
  const notifications = await loadModule();
  if (!notifications) return;

  const ours = (await scheduledIdentifiers(notifications)).filter(
    (identifier) => identifier.startsWith(ALARM_ID_PREFIX) || identifier === LEGACY_TEST_ID
  );

  await Promise.all(
    ours.map((identifier) => notifications.cancelScheduledNotificationAsync(identifier).catch(() => undefined))
  );
}

export async function countScheduledAlarms(): Promise<number> {
  const notifications = await loadModule();
  if (!notifications) return 0;
  const nativeCount = await nativeScheduledAlarmCount();
  if (nativeCount !== null && nativeCount > 0) return nativeCount;
  const identifiers = await scheduledIdentifiers(notifications);
  return identifiers.filter((identifier) => identifier.startsWith(ALARM_ID_PREFIX)).length;
}

