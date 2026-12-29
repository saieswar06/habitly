import { useEffect } from 'react';
import { Pressable, StyleSheet, type StyleProp, type ViewStyle } from 'react-native';
import Animated, {
  interpolate,
  interpolateColor,
  useAnimatedStyle,
  useSharedValue,
  withSpring
} from 'react-native-reanimated';
import { useTheme } from '../../theme/ThemeProvider';
import { useReducedMotion } from '../../hooks/useReducedMotion';

const TRACK_WIDTH = 52;
const TRACK_HEIGHT = 30;
const THUMB_SIZE = 24;
const THUMB_PADDING = 3;
const THUMB_TRAVEL = TRACK_WIDTH - THUMB_SIZE - THUMB_PADDING * 2;

export interface SwitchControlProps {
  value: boolean;
  onValueChange?: (value: boolean) => void;
  disabled?: boolean;
  accessibilityLabel?: string;
  style?: StyleProp<ViewStyle>;
}

// Squash-and-stretch toggle: the track squashes while pressed and springs
// back with a bounce; the thumb stretches as it travels between states.
export function SwitchControl({
  value,
  onValueChange,
  disabled = false,
  accessibilityLabel,
  style
}: SwitchControlProps) {
  const { colors, mode } = useTheme();
  const reducedMotion = useReducedMotion();

  const progress = useSharedValue(value ? 1 : 0);
  const press = useSharedValue(0);

  useEffect(() => {
    progress.value = reducedMotion
      ? value
        ? 1
        : 0
      : withSpring(value ? 1 : 0, { damping: 14, stiffness: 180, mass: 0.9 });
  }, [value, reducedMotion, progress]);

  const offTrack = mode === 'dark' ? colors.recessed : colors.sage;

  const trackStyle = useAnimatedStyle(() => ({
    backgroundColor: interpolateColor(progress.value, [0, 1], [offTrack, colors.primary]),
    transform: [
      { scaleX: interpolate(press.value, [0, 1], [1, 1.08]) },
      { scaleY: interpolate(press.value, [0, 1], [1, 0.8]) }
    ]
  }));

  const thumbStyle = useAnimatedStyle(() => {
    const wave = Math.sin(progress.value * Math.PI);
    return {
      backgroundColor: interpolateColor(progress.value, [0, 1], [colors.floating, colors.onPrimary]),
      transform: [
        { translateX: interpolate(progress.value, [0, 1], [0, THUMB_TRAVEL]) },
        { scaleX: 1 + 0.25 * wave },
        { scaleY: 1 - 0.15 * wave }
      ]
    };
  });

  const handlePressIn = (): void => {
    'worklet';
    press.value = reducedMotion ? 1 : withSpring(1, { damping: 20, stiffness: 320 });
  };

  const handlePressOut = (): void => {
    'worklet';
    press.value = reducedMotion ? 0 : withSpring(0, { damping: 9, stiffness: 220, mass: 0.8 });
  };


  return (
    <Pressable
      style={[styles.wrap, disabled && styles.disabled, style]}
      accessibilityRole="switch"
      accessibilityState={{ checked: value, disabled }}
      accessibilityLabel={accessibilityLabel}
      disabled={disabled}
      hitSlop={8}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      onPress={() => onValueChange?.(!value)}
    >
      <Animated.View style={[styles.track, trackStyle]}>
        <Animated.View style={[styles.thumb, thumbStyle]} />
      </Animated.View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  wrap: { paddingVertical: 4 },
  track: {
    width: TRACK_WIDTH,
    height: TRACK_HEIGHT,
    borderRadius: TRACK_HEIGHT / 2,
    justifyContent: 'center'
  },
  thumb: {
    width: THUMB_SIZE,
    height: THUMB_SIZE,
    borderRadius: THUMB_SIZE / 2,
    marginLeft: THUMB_PADDING,
    shadowColor: '#000',
    shadowOpacity: 0.18,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2
  },
  disabled: { opacity: 0.5 }
});
