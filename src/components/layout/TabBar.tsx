import { useEffect, useState } from 'react';
import { useRouter } from 'expo-router';
import type { BottomTabBarProps } from 'expo-router/js-tabs';
import { Pressable, StyleSheet, View, type LayoutChangeEvent } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Animated, {
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  withSpring
} from 'react-native-reanimated';
import { useReducedMotion } from '../../hooks/useReducedMotion';
import { useTheme } from '../../theme/ThemeProvider';
import { radius, spacing } from '../../theme/tokens';
import { Icon } from '../ui/Icon';
import { NeumorphicSurface } from '../ui/NeumorphicSurface';

const TAB_META: Record<string, { label: string; icon: string; iconActive: string }> = {
  index: { label: 'Today', icon: 'today-outline', iconActive: 'today' },
  calendar: { label: 'Calendar', icon: 'calendar-outline', iconActive: 'calendar' },
  analytics: { label: 'Trends', icon: 'stats-chart-outline', iconActive: 'stats-chart' },
  settings: { label: 'Settings', icon: 'settings-outline', iconActive: 'settings' }
};

// Soft, premium motion: slow glides with generous damping, snappy presses.
const SPRING = { damping: 22, stiffness: 150, mass: 1 };
const GLIDE = { damping: 26, stiffness: 130, mass: 1.05 };
const PRESS = { damping: 20, stiffness: 260, mass: 0.8 };

interface TabItemProps {
  routeKey: string;
  routeName: string;
  focused: boolean;
  onPress: () => void;
}

interface SlotLayout {
  x: number;
  width: number;
}

function TabItem({ routeKey, routeName, focused, onPress }: TabItemProps) {
  const { colors } = useTheme();
  const reducedMotion = useReducedMotion();
  const meta = TAB_META[routeName] ?? { label: routeName, icon: 'ellipse-outline', iconActive: 'ellipse' };

  const focus = useSharedValue(focused ? 1 : 0);
  const press = useSharedValue(0);

  useEffect(() => {
    focus.value = reducedMotion ? (focused ? 1 : 0) : withSpring(focused ? 1 : 0, SPRING);
  }, [focused, reducedMotion, focus]);

  const iconStyle = useAnimatedStyle(() => ({
    transform: [
      {
        scale: interpolate(press.value, [0, 1], [1, 0.84]) * interpolate(focus.value, [0, 1], [0.95, 1.05])
      },
      { translateY: interpolate(focus.value, [0, 1], [0, -1.5]) }
    ]
  }));

  return (
    <Pressable
      key={routeKey}
      accessibilityRole="tab"
      accessibilityLabel={meta.label}
      accessibilityState={{ selected: focused }}
      onPress={onPress}
      onPressIn={() => {
        press.value = reducedMotion ? 1 : withSpring(1, PRESS);
      }}
      onPressOut={() => {
        press.value = reducedMotion ? 0 : withSpring(0, SPRING);
      }}
      style={({ pressed }) => [styles.item, { opacity: pressed ? 0.92 : 1 }]}
    >
      <View style={styles.pill}>
        <Animated.View style={iconStyle}>
          <Icon
            name={focused ? meta.iconActive : meta.icon}
            size={22}
            color={focused ? colors.primary : colors.textMuted}
          />
        </Animated.View>
      </View>
    </Pressable>
  );
}

export function TabBar({ state, emitter, navigateToTab }: BottomTabBarProps) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const reducedMotion = useReducedMotion();
  const fabScale = useSharedValue(1);

  const animateFab = (value: number): void => {
    fabScale.value = reducedMotion ? value : withSpring(value, { damping: 18, stiffness: 200, mass: 0.9 });
  };

  const fabStyle = useAnimatedStyle(() => ({
    transform: [{ scale: fabScale.value }]
  }));

  // Measure both the tab group and each slot. The slot's x is local to its
  // group, so the group offset is required for a track-relative position.
  const tabCount = state.routes.length;
  const [groupPositions, setGroupPositions] = useState<number[]>([]);
  const [slotLayouts, setSlotLayouts] = useState<SlotLayout[]>([]);
  const activeIndex = useSharedValue(state.index);

  useEffect(() => {
    activeIndex.value = reducedMotion ? state.index : withSpring(state.index, GLIDE);
  }, [state.index, reducedMotion, activeIndex]);

  const recordGroupPosition = (index: number) => (event: LayoutChangeEvent): void => {
    const x = event.nativeEvent.layout.x;
    setGroupPositions((previous) => {
      if (previous[index] === x) return previous;
      const next = [...previous];
      next[index] = x;
      return next;
    });
  };

  const recordSlotLayout = (index: number) => (event: LayoutChangeEvent): void => {
    const { x, width } = event.nativeEvent.layout;
    setSlotLayouts((previous) => {
      const current = previous[index];
      if (current?.x === x && current.width === width) return previous;
      const next = [...previous];
      next[index] = { x, width };
      return next;
    });
  };

  const indicatorStyle = useAnimatedStyle(() => {
    if (
      groupPositions.length < 2 ||
      slotLayouts.length < tabCount ||
      slotLayouts.some((layout) => layout === undefined)
    ) {
      return { opacity: 0 };
    }
    const positions = slotLayouts.map((layout, index) => {
      const groupIndex = index < 2 ? 0 : 1;
      return groupPositions[groupIndex] + layout.x + layout.width / 2 - 22;
    });
    const left = interpolate(
      activeIndex.value,
      positions.map((_, index) => index),
      positions
    );
    return {
      opacity: 1,
      transform: [{ translateX: left }]
    };
  });

  const items = state.routes.map((route, index) => {
    const focused = state.index === index;

    const onPress = (): void => {
      const event = emitter.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
      if (focused || event.defaultPrevented) return;
      navigateToTab(route.key);
    };

    return (
      <TabItem
        key={route.key}
        routeKey={route.key}
        routeName={route.name}
        focused={focused}
        onPress={onPress}
      />
    );
  });

  const addButton = (
    <Animated.View style={fabStyle}>
      <Pressable
        key="add"
        accessibilityRole="button"
        accessibilityLabel="New habit"
        onPress={() => {
          router.push('/habit/new');
        }}
        onPressIn={() => animateFab(0.9)}
        onPressOut={() => animateFab(1)}
        style={({ pressed }) => [
          styles.fab,
          {
            backgroundColor: colors.primary,
            shadowColor: colors.primaryDeep,
            opacity: pressed ? 0.9 : 1
          }
        ]}
      >
        <Icon name="add" size={26} color={colors.onPrimary} />
      </Pressable>
    </Animated.View>
  );

  return (
    <View
      pointerEvents="box-none"
      style={[styles.container, { paddingBottom: Math.max(insets.bottom, spacing.sm) }]}
    >
      <NeumorphicSurface
        variant="floating"
        radiusSize={radius.pill}
        style={[
          styles.bar,
          {
            backgroundColor: colors.surface,
            borderTopColor: colors.highlightEdge,
            borderLeftColor: colors.highlightEdge,
            borderBottomColor: colors.shadowEdge,
            borderRightColor: colors.shadowEdge
          }
        ]}
      >
        <View style={styles.track}>
          <Animated.View
            style={[styles.indicator, indicatorStyle, { backgroundColor: colors.primarySoft }]}
            pointerEvents="none"
          />
          <View
            style={styles.tabGroup}
            pointerEvents="box-none"
            onLayout={recordGroupPosition(0)}
          >
            {items.slice(0, 2).map((item, index) => (
              <View
                key={state.routes[index].key}
                style={styles.slot}
                onLayout={recordSlotLayout(index)}
              >
                {item}
              </View>
            ))}
          </View>
          <View style={styles.fabSlot}>{addButton}</View>
          <View
            style={styles.tabGroup}
            pointerEvents="box-none"
            onLayout={recordGroupPosition(1)}
          >
            {items.slice(2).map((item, index) => (
              <View
                key={state.routes[index + 2].key}
                style={styles.slot}
                onLayout={recordSlotLayout(index + 2)}
              >
                {item}
              </View>
            ))}
          </View>
        </View>
      </NeumorphicSurface>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: 'center',
    paddingHorizontal: spacing.md
  },
  bar: {
    alignSelf: 'center',
    width: '100%',
    maxWidth: 640,
    paddingHorizontal: spacing.sm,
    paddingVertical: 8,
    borderRadius: radius.pill,
    borderWidth: 1
  },
  track: {
    flexDirection: 'row',
    alignItems: 'center'
  },
  indicator: {
    position: 'absolute',
    top: '50%',
    marginTop: -22,
    left: 0,
    width: 44,
    height: 44,
    borderRadius: 22,
    opacity: 0,
    transform: [{ translateX: -44 }]
  },
  tabGroup: { flex: 1, flexDirection: 'row', alignItems: 'center' },
  slot: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  item: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 2
  },
  pill: {
    width: 44,
    height: 44,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center'
  },
  fabSlot: { flex: 0.95, alignItems: 'center', justifyContent: 'center' },
  fab: {
    width: 52,
    height: 52,
    borderRadius: 26,
    alignItems: 'center',
    justifyContent: 'center',
    shadowOpacity: 0.3,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 5 },
    elevation: 7
  }
});
