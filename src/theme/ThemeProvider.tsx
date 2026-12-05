import { createContext, useContext, useMemo, type ReactNode } from 'react';
import { useColorScheme } from 'react-native';
import { usePrefsStore } from '../store/usePrefsStore';
import { darkColors, lightColors, type Theme } from './tokens';

const ThemeContext = createContext<Theme>({ mode: 'dark', colors: darkColors });

export function ThemeProvider({ children }: { children: ReactNode }) {
  const scheme = useColorScheme();
  const preference = usePrefsStore((state) => state.prefs.theme);

  const theme = useMemo<Theme>(() => {
    const mode = preference === 'system' ? (scheme === 'light' ? 'light' : 'dark') : preference;
    return { mode, colors: mode === 'light' ? lightColors : darkColors };
  }, [preference, scheme]);

  return <ThemeContext.Provider value={theme}>{children}</ThemeContext.Provider>;
}

export function useTheme(): Theme {
  return useContext(ThemeContext);
}
