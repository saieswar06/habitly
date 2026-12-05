import { create } from 'zustand';
import type { AlarmSoundId, CustomAlarmSound, Preferences, ThemePreference, Weekday } from '../types';
import { DEFAULT_ALARM_SOUND, isAlarmSoundId } from '../types';
import { loadPreferences, savePreferences } from '../db/storage';
import { normalizeCustomAlarmSound } from '../utils/alarm';
import { normalizeCategoryList } from '../utils/categories';

export const defaultPreferences: Preferences = {
  displayName: '',
  theme: 'dark',
  weekStartsOn: 1,
  customCategories: [],
  defaultAlarmSound: DEFAULT_ALARM_SOUND,
  customAlarmSound: null
};

interface PrefsState {
  prefs: Preferences;
  ready: boolean;
  hydrate: () => Promise<void>;
  update: (patch: Partial<Preferences>) => void;
  setTheme: (theme: ThemePreference) => void;
  setWeekStartsOn: (weekStartsOn: Weekday) => void;
  setDefaultAlarmSound: (sound: AlarmSoundId) => void;
  setCustomAlarmSound: (customSound: CustomAlarmSound | null) => void;
  addCustomCategory: (label: string) => void;
  removeCustomCategory: (label: string) => void;
}

export const usePrefsStore = create<PrefsState>((set, get) => ({
  prefs: defaultPreferences,
  ready: false,
  hydrate: async () => {
    const stored = await loadPreferences();
    const defaultAlarmSound = isAlarmSoundId(stored.defaultAlarmSound)
      ? stored.defaultAlarmSound
      : defaultPreferences.defaultAlarmSound;
    const customAlarmSound = normalizeCustomAlarmSound(stored.customAlarmSound);
    set({
      prefs: {
        ...defaultPreferences,
        ...stored,
        defaultAlarmSound,
        customAlarmSound
      },
      ready: true
    });
  },
  update: (patch) => {
    const next = { ...get().prefs, ...patch };
    set({ prefs: next });
    void savePreferences(next);
  },
  setTheme: (theme) => get().update({ theme }),
  setWeekStartsOn: (weekStartsOn) => get().update({ weekStartsOn }),
  setDefaultAlarmSound: (defaultAlarmSound) => get().update({ defaultAlarmSound }),
  setCustomAlarmSound: (customAlarmSound) => get().update({ customAlarmSound }),
  addCustomCategory: (label) => {
    get().update({ customCategories: normalizeCategoryList([...get().prefs.customCategories, label]) });
  },
  removeCustomCategory: (label) => {
    const key = label.trim().toLowerCase();
    get().update({
      customCategories: get().prefs.customCategories.filter((entry) => entry.toLowerCase() !== key)
    });
  }
}));
