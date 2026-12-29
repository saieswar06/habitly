import { useCallback, useEffect, useState } from 'react';
import { AppState } from 'react-native';
import {
  alarmsSupported,
  configureAlarms,
  countScheduledAlarms,
  getAlarmPermission,
  getAlarmSetup,
  openAlarmSystemSettings,
  requestAlarmPermission,
  syncHabitAlarms,
  type AlarmSetupItem
} from '../services/alarms';
import { useHabitStore } from '../store/useHabitStore';

export interface AlarmStatus {
  supported: boolean;
  granted: boolean;
  canAskAgain: boolean;
  platformAlarmGranted: boolean;
  scheduled: number;
  loading: boolean;
  setup: AlarmSetupItem[];
  refresh: () => Promise<void>;
  request: () => Promise<boolean>;
  openSettings: (target: AlarmSetupItem['id']) => Promise<void>;
}

export function useAlarmStatus(): AlarmStatus {
  const [supported, setSupported] = useState(alarmsSupported());
  const [granted, setGranted] = useState(false);
  const [canAskAgain, setCanAskAgain] = useState(true);
  const [platformAlarmGranted, setPlatformAlarmGranted] = useState(false);
  const [scheduled, setScheduled] = useState(0);
  const [loading, setLoading] = useState(true);
  const [setup, setSetup] = useState<AlarmSetupItem[]>([]);

  const refresh = useCallback(async () => {
    const [permission, items] = await Promise.all([getAlarmPermission(), getAlarmSetup()]);
    const count = permission.granted || permission.platformAlarmGranted
      ? await countScheduledAlarms()
      : 0;
    setSupported(permission.supported);
    setGranted(permission.granted);
    setCanAskAgain(permission.canAskAgain);
    setPlatformAlarmGranted(permission.platformAlarmGranted);
    setScheduled(count);
    setSetup(items);
    setLoading(false);
  }, []);

  const request = useCallback(async () => {
    const permission = await requestAlarmPermission();
    setSupported(permission.supported);
    setGranted(permission.granted);
    setCanAskAgain(permission.canAskAgain);
    setPlatformAlarmGranted(permission.platformAlarmGranted);
    if (permission.granted || permission.platformAlarmGranted) {
      await configureAlarms();
      await syncHabitAlarms(useHabitStore.getState().habits);
    }
    await refresh();
    return permission.granted || permission.platformAlarmGranted;
  }, [refresh]);

  const openSettings = useCallback(async (target: AlarmSetupItem['id']) => {
    await openAlarmSystemSettings(target);
    await refresh();
  }, [refresh]);

  useEffect(() => {
    const initialRefresh = setTimeout(() => {
      void refresh();
    }, 0);
    const subscription = AppState.addEventListener('change', (next) => {
      if (next === 'active') void refresh();
    });
    return () => {
      clearTimeout(initialRefresh);
      subscription.remove();
    };
  }, [refresh]);

  return {
    supported,
    granted,
    canAskAgain,
    platformAlarmGranted,
    scheduled,
    loading,
    setup,
    refresh,
    request,
    openSettings
  };
}
