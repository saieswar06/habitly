import { useRouter } from 'expo-router';
import type { BottomTabBarProps } from 'expo-router/js-tabs';
import { Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../../theme/ThemeProvider';
import { radius, spacing } from '../../theme/tokens';
import { AppText } from '../ui/AppText';
import { GlassSurface } from '../ui/GlassSurface';
import { Icon } from '../ui/Icon';

const TAB_META: Record<string, { label: string; icon: string; iconActive: string }> = {
  index: { label: 'Today', icon: 'today-outline', iconActive: 'today' },
  calendar: { label: 'Calendar', icon: 'calendar-outline', iconActive: 'calendar' },
  analytics: { label: 'Trends', icon: 'stats-chart-outline', iconActive: 'stats-chart' },
  settings: { label: 'Settings', icon: 'settings-outline', iconActive: 'settings' }
};

export function TabBar({ state, emitter, navigateToTab }: BottomTabBarProps) {
  const { colors, mode } = useTheme();
  const insets = useSafeAreaInsets();
  const router = useRouter();

  const items = state.routes.map((route, index) => {
    const focused = state.index === index;
    const meta = TAB_META[route.name] ?? { label: route.name, icon: 'ellipse-outline', iconActive: 'ellipse' };

    const onPress = (): void => {
      const event = emitter.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
      if (focused || event.defaultPrevented) return;
      navigateToTab(route.key);
    };

    return (
      <Pressable
        key={route.key}
        accessibilityRole="tab"
        accessibilityLabel={meta.label}
        accessibilityState={{ selected: focused }}
        onPress={onPress}
        style={styles.item}
      >
        <Icon name={focused ? meta.iconActive : meta.icon} size={21} color={focused ? colors.primary : colors.textMuted} />
        <AppText variant="caption" style={{ color: focused ? colors.primary : colors.textMuted }}>
          {meta.label}
        </AppText>
      </Pressable>
    );
  });

  const addButton = (
    <Pressable
      key="add"
      accessibilityRole="button"
      accessibilityLabel="New habit"
      onPress={() => {
        router.push('/habit/new');
      }}
      style={({ pressed }) => [
        styles.fab,
        {
          backgroundColor: colors.primary,
          shadowColor: colors.primary,
          opacity: pressed ? 0.86 : 1
        }
      ]}
    >
      <Icon name="add" size={26} color={colors.onPrimary} />
    </Pressable>
  );

  return (
    <View
      pointerEvents="box-none"
      style={[styles.container, { paddingBottom: Math.max(insets.bottom, spacing.sm) }]}
    >
      <GlassSurface
        tone="surface"
        intensity={mode === 'dark' ? 42 : 48}
        style={[styles.bar, { shadowColor: '#000000' }]}
      >
        {items.slice(0, 2)}
        <View style={styles.fabSlot}>
          {addButton}
          <AppText variant="caption" style={[styles.fabLabel, { color: colors.textMuted }]}>
            Create
          </AppText>
        </View>
        {items.slice(2)}
      </GlassSurface>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: 'center'
  },
  bar: {
    alignSelf: 'center',
    width: '95%',
    maxWidth: 640,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.xs,
    paddingVertical: spacing.xs,
    borderRadius: radius.pill,
    shadowOpacity: 0.12,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 5 },
    elevation: 8
  },
  item: { flex: 1, alignItems: 'center', gap: 2, paddingVertical: 6 },
  fabSlot: { flex: 1, alignItems: 'center', gap: 2, paddingVertical: 2 },
  fabLabel: { marginTop: 0 },
  fab: {
    width: 44,
    height: 44,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center'
  }
});
