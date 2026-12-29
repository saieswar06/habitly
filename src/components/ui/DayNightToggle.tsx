import { useEffect } from 'react';
import { Pressable, StyleSheet, type StyleProp, type ViewStyle } from 'react-native';
import Animated, {
  interpolate,
  interpolateColor,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming
} from 'react-native-reanimated';
import { Icon } from './Icon';

const TRACK_WIDTH = 66;
const TRACK_HEIGHT = 32;
const KNOB_SIZE = 26;
const KNOB_PADDING = 3;
const KNOB_TRAVEL = TRACK_WIDTH - KNOB_SIZE - KNOB_PADDING * 2;

export interface DayNightToggleProps {
  dark: boolean;
  onToggle: (dark: boolean) => void;
  disabled?: boolean;
  accessibilityLabel?: string;
  style?: StyleProp<ViewStyle>;
}

// Sun/moon day-night toggle: the knob morphs between a glowing sun and a
// crescent moon while the sky shifts between day and night.
export function DayNightToggle({
  dark,
  onToggle,
  disabled = false,
  accessibilityLabel,
  style
}: DayNightToggleProps) {
  const progress = useSharedValue(dark ? 1 : 0);

  useEffect(() => {
    progress.value = withSpring(dark ? 1 : 0, { damping: 15, stiffness: 170, mass: 0.9 });
  }, [dark, progress]);

  const trackStyle = useAnimatedStyle(() => ({
    backgroundColor: interpolateColor(progress.value, [0, 1], ['#8FD3F4', '#1B2A4A'])
  }));

  const knobStyle = useAnimatedStyle(() => {
    const glow = interpolate(progress.value, [0, 1], [0, 1]);
    return {
      backgroundColor: interpolateColor(progress.value, [0, 1], ['#FFD54F', '#E8EDF5']),
      shadowColor: interpolateColor(progress.value, [0, 1], ['#FFB300', '#C9D6FF']),
      shadowOpacity: interpolate(glow, [0, 1], [0.55, 0.85]),
      shadowRadius: interpolate(glow, [0, 1], [6, 12]),
      transform: [{ translateX: interpolate(progress.value, [0, 1], [0, KNOB_TRAVEL]) }]
    };
  });

  const sunStyle = useAnimatedStyle(() => ({
    opacity: withTiming(1 - progress.value, { duration: 180 }),
    transform: [
      { scale: interpolate(progress.value, [0, 1], [1, 0.4]) },
      { rotate: `${interpolate(progress.value, [0, 1], [0, -90])}deg` }
    ]
  }));

  const moonStyle = useAnimatedStyle(() => ({
    opacity: withTiming(progress.value, { duration: 180 }),
    transform: [
      { scale: interpolate(progress.value, [0, 1], [0.4, 1]) },
      { rotate: `${interpolate(progress.value, [0, 1], [90, 0])}deg` }
    ]
  }));

  const starStyle = useAnimatedStyle(() => ({
    opacity: interpolate(progress.value, [0.35, 0.8], [0, 1])
  }));

  return (
    <Pressable
      accessibilityRole="switch"
      accessibilityState={{ checked: dark, disabled }}
      accessibilityLabel={accessibilityLabel}
      disabled={disabled}
      hitSlop={8}
      onPress={() => onToggle(!dark)}
      style={[styles.wrap, disabled && styles.disabled, style]}
    >
      <Animated.View style={[styles.track, trackStyle]}>
        <Animated.View style={[styles.star, styles.starA, starStyle]} />
        <Animated.View style={[styles.star, styles.starB, starStyle]} />
        <Animated.View style={[styles.star, styles.starC, starStyle]} />
        <Animated.View style={[styles.knob, knobStyle]}>
          <Animated.View style={[styles.face, sunStyle]} pointerEvents="none">
            <Icon name="sunny" size={16} color="#E8940A" />
          </Animated.View>
          <Animated.View style={[styles.face, styles.faceMoon, moonStyle]} pointerEvents="none">
            <Icon name="moon" size={15} color="#5C6B8A" />
          </Animated.View>
        </Animated.View>
      </Animated.View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  wrap: { alignSelf: 'flex-start' },
  track: {
    width: TRACK_WIDTH,
    height: TRACK_HEIGHT,
    borderRadius: TRACK_HEIGHT / 2,
    justifyContent: 'center',
    overflow: 'hidden'
  },
  knob: {
    position: 'absolute',
    left: KNOB_PADDING,
    width: KNOB_SIZE,
    height: KNOB_SIZE,
    borderRadius: KNOB_SIZE / 2,
    alignItems: 'center',
    justifyContent: 'center',
    shadowOffset: { width: 0, height: 0 }
  },
  face: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: 'center',
    justifyContent: 'center'
  },
  faceMoon: { paddingLeft: 2 },
  star: {
    position: 'absolute',
    borderRadius: 1,
    backgroundColor: 'rgba(255,255,255,0.9)'
  },
  starA: { top: 8, right: 14, width: 2, height: 2 },
  starB: { top: 18, right: 24, width: 1.5, height: 1.5 },
  starC: { top: 6, right: 32, width: 1.5, height: 1.5 },
  disabled: { opacity: 0.5 }
});
