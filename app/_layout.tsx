import {
  PlusJakartaSans_400Regular,
  PlusJakartaSans_500Medium,
  PlusJakartaSans_600SemiBold,
  PlusJakartaSans_700Bold
} from '@expo-google-fonts/plus-jakarta-sans';
import { Stack } from 'expo-router';
import { BlurTargetView } from 'expo-blur';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useFonts } from 'expo-font';
import type { ComponentRef } from 'react';
import { useEffect, useRef, useState } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { LoadingState } from '../src/components/ui/LoadingState';
import { ToastHost } from '../src/components/ui/ToastHost';
import { AppBackdrop } from '../src/components/ui/AppBackdrop';
import { GlassBlurTargetContext } from '../src/components/ui/GlassSurface';
import { useHabitStore } from '../src/store/useHabitStore';
import { usePrefsStore } from '../src/store/usePrefsStore';
import { useAlarmResponses } from '../src/hooks/useAlarmResponses';
import { useAlarmSync } from '../src/hooks/useAlarmSync';
import { useReducedMotion } from '../src/hooks/useReducedMotion';
import { ThemeProvider, useTheme } from '../src/theme/ThemeProvider';

void SplashScreen.preventAutoHideAsync().catch(() => undefined);

export const unstable_settings = {
  anchor: '(tabs)'
};

export default function RootLayout() {
  const [fontsLoaded] = useFonts({
    PlusJakartaSans_400Regular,
    PlusJakartaSans_500Medium,
    PlusJakartaSans_600SemiBold,
    PlusJakartaSans_700Bold
  });
  const [hydrated, setHydrated] = useState(false);
  const hydrateHabits = useHabitStore((state) => state.hydrate);
  const hydratePrefs = usePrefsStore((state) => state.hydrate);

  useEffect(() => {
    let active = true;
    void Promise.all([hydrateHabits(), hydratePrefs()]).finally(() => {
      if (active) setHydrated(true);
    });
    return () => {
      active = false;
    };
  }, [hydrateHabits, hydratePrefs]);

  const ready = fontsLoaded && hydrated;

  useEffect(() => {
    if (ready) void SplashScreen.hideAsync().catch(() => undefined);
  }, [ready]);

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <ThemeProvider>{ready ? <RootNavigator /> : <BootingScreen />}</ThemeProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

function BootingScreen() {
  return <LoadingState />;
}

function RootNavigator() {
  const { colors, mode } = useTheme();
  const reducedMotion = useReducedMotion();
  const blurTargetRef = useRef<ComponentRef<typeof View>>(null);
  useAlarmSync();
  useAlarmResponses();

  return (
    <GlassBlurTargetContext.Provider value={Platform.OS === 'android' ? blurTargetRef : null}>
      <View style={[styles.navigator, { backgroundColor: colors.bg }]}>
        <BlurTargetView
          ref={blurTargetRef}
          pointerEvents="none"
          style={[StyleSheet.absoluteFill, { backgroundColor: colors.bg }]}
        >
          <AppBackdrop />
        </BlurTargetView>
        <StatusBar style={mode === 'dark' ? 'light' : 'dark'} />
        <Stack
          screenOptions={{
            headerShown: false,
            contentStyle: { backgroundColor: colors.bg },
            animation: reducedMotion ? ('fade' as const) : ('fade_from_bottom' as const),
            animationDuration: reducedMotion ? 1 : 280
          }}
        >
          <Stack.Screen name="(tabs)" />
          <Stack.Screen
            name="habit/new"
            options={{
              presentation: 'modal',
              animation: reducedMotion ? ('fade' as const) : ('slide_from_bottom' as const),
              animationDuration: reducedMotion ? 1 : 280
            }}
          />
          <Stack.Screen name="habit/[id]/index" />
          <Stack.Screen
            name="habit/[id]/edit"
            options={{
              presentation: 'modal',
              animation: reducedMotion ? ('fade' as const) : ('slide_from_bottom' as const),
              animationDuration: reducedMotion ? 1 : 280
            }}
          />
          <Stack.Screen name="alarm/[id]" options={{ presentation: 'fullScreenModal', gestureEnabled: false }} />
          <Stack.Screen name="+not-found" />
        </Stack>
        <ToastHost />
      </View>
    </GlassBlurTargetContext.Provider>
  );
}

const styles = StyleSheet.create({
  navigator: { flex: 1 }
});
