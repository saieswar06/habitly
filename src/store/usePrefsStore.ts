import { create } from 'zustand';
import type {
  ThemeStylePreference,
  AlarmSoundId,
  CustomAlarmSound,
  CustomCategoryEntry,
  Preferences,
  ThemePreference,
  Weekday
} from '../types';
import { DEFAULT_ALARM_SOUND, isAlarmSoundId } from '../types';
import { loadPreferences, savePreferences } from '../db/storage';
import { normalizeCustomAlarmSound } from '../utils/alarm';
import { normalizeCategoryList } from '../utils/categories';

export const defaultPreferences: Preferences = {
  displayName: '',
  theme: 'dark',
  themeStyle: 'glacier-blue',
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
  addCustomCategory: (entry: CustomCategoryEntry) => void;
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
    const legacyAccent = (stored as Partial<Preferences> & { accent?: unknown }).accent;
    const isThemeStyle = (value: unknown): value is ThemeStylePreference =>
      value === 'pistachio' || value === 'cherry-cola' || value === 'glacier-blue' || value === 'lavender';
    const themeStyle: ThemeStylePreference = isThemeStyle(stored.themeStyle)
      ? stored.themeStyle
      : isThemeStyle(legacyAccent)
        ? legacyAccent
        : 'glacier-blue';
    const theme: ThemePreference = stored.theme === 'light' ? 'light' : 'dark';
    set({
      prefs: {
        ...defaultPreferences,
        ...stored,
        theme,
        themeStyle,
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
  addCustomCategory: (entry) => {
    get().update({ customCategories: normalizeCategoryList([...get().prefs.customCategories, entry]) });
  },
  removeCustomCategory: (label) => {
    const key = label.trim().toLowerCase();
    get().update({
      customCategories: get().prefs.customCategories.filter((existing) => existing.label.toLowerCase() !== key)
    });
  }
}));
