import { createContext, useContext, useMemo, type ReactNode } from 'react';
import { usePrefsStore } from '../store/usePrefsStore';
import { themePalettes, type Theme } from './tokens';

const ThemeContext = createContext<Theme>({ mode: 'dark', colors: themePalettes.pistachio.dark });

export function ThemeProvider({ children }: { children: ReactNode }) {
  const preference = usePrefsStore((state) => state.prefs.theme);
  const themeStyle = usePrefsStore((state) => state.prefs.themeStyle);

  const theme = useMemo<Theme>(
    () => ({
      mode: preference,
      colors: themePalettes[themeStyle][preference]
    }),
    [preference, themeStyle]
  );

  return <ThemeContext.Provider value={theme}>{children}</ThemeContext.Provider>;
}

export function useTheme(): Theme {
  return useContext(ThemeContext);
}
