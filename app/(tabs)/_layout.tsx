import { Tabs } from 'expo-router/js-tabs';
import { TabBar } from '../../src/components/layout/TabBar';
import { useReducedMotion } from '../../src/hooks/useReducedMotion';

export default function TabsLayout() {
  const reducedMotion = useReducedMotion();

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        animation: 'fade',
        transitionSpec: {
          animation: 'timing',
          config: { duration: reducedMotion ? 1 : 220 }
        }
      }}
      tabBar={(props) => <TabBar {...props} />}
    >
      <Tabs.Screen name="index" options={{ title: 'Today' }} />
      <Tabs.Screen name="calendar" options={{ title: 'Calendar' }} />
      <Tabs.Screen name="analytics" options={{ title: 'Trends' }} />
      <Tabs.Screen name="settings" options={{ title: 'Settings' }} />
    </Tabs>
  );
}
