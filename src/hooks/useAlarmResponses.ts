import { useRouter } from 'expo-router';
import type { Notification, NotificationResponse } from 'expo-notifications';
import { useEffect } from 'react';
import { Platform } from 'react-native';
import { playAlarmSound, stopAlarmSound } from '../services/alarmAudio';
import { ALARM_ACTION_DONE, habitIdFromResponseData, parseAlarmId } from '../services/alarms';
import { useHabitStore } from '../store/useHabitStore';
import { completionId, DEFAULT_ALARM_SOUND } from '../types';
import { todayKey } from '../utils/date';

export function useAlarmResponses(): void {
  const router = useRouter();

  useEffect(() => {
    if (Platform.OS === 'web') return;

    let active = true;
    let responseSubscription: { remove: () => void } | null = null;
    let receivedSubscription: { remove: () => void } | null = null;
    const handled = new Set<string>();

    const handleReceived = (notification: Notification) => {
      const request = notification.request;
      const habitId = habitIdFromResponseData(request.content.data) ?? parseAlarmId(request.identifier)?.habitId;
      if (!habitId) return;
      const habit = useHabitStore.getState().habits.find((entry) => entry.id === habitId);
      if (!habit?.alarm) return;
      void playAlarmSound(habit.alarm.sound ?? DEFAULT_ALARM_SOUND, habit.alarm.customSound);
    };

    const handle = (response: NotificationResponse) => {
      stopAlarmSound();
      const request = response.notification.request;
      const habitId = habitIdFromResponseData(request.content.data) ?? parseAlarmId(request.identifier)?.habitId;
      if (!habitId) return;

      const habit = useHabitStore.getState().habits.find((entry) => entry.id === habitId);
      if (!habit) return;

      if (response.actionIdentifier === ALARM_ACTION_DONE) {
        const dateKey = todayKey();
        const id = completionId(habitId, dateKey);
        const alreadyDone = useHabitStore.getState().completions.some((completion) => completion.id === id);
        if (!alreadyDone) useHabitStore.getState().toggleCompletion(habitId, dateKey);
        router.replace('/');
        return;
      }

      if (!habit.alarm) {
        router.push(`/habit/${habitId}`);
        return;
      }

      router.push({
        pathname: '/alarm/[id]',
        params: { id: habitId, alarmId: request.identifier }
      });
    };

    void (async () => {
      const notifications = await import('expo-notifications').catch(() => null);
      if (!notifications || !active) return;

      const last = notifications.getLastNotificationResponse();
      if (last) {
        const key = `${last.notification.request.identifier}:${last.actionIdentifier}`;
        if (!handled.has(key)) {
          handled.add(key);
          handle(last);
        }
        notifications.clearLastNotificationResponse();
      }

      receivedSubscription = notifications.addNotificationReceivedListener(handleReceived);
      responseSubscription = notifications.addNotificationResponseReceivedListener((response) => {
        const key = `${response.notification.request.identifier}:${response.actionIdentifier}:${response.notification.date}`;
        if (handled.has(key)) return;
        handled.add(key);
        handle(response);
      });
    })();

    return () => {
      active = false;
      receivedSubscription?.remove();
      responseSubscription?.remove();
    };
  }, [router]);
}
