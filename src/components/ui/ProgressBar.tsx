import { useEffect, useState } from 'react';
import { Animated, Easing, StyleSheet } from 'react-native';
import { useReducedMotion } from '../../hooks/useReducedMotion';
import { useTheme } from '../../theme/ThemeProvider';
import { NeumorphicSurface } from './NeumorphicSurface';

export interface ProgressBarProps {
  progress: number;
  color?: string;
  height?: number;
}

export function ProgressBar({ progress, color, height = 7 }: ProgressBarProps) {
  const { colors } = useTheme();
  const reducedMotion = useReducedMotion();
  const clamped = Math.max(0, Math.min(1, Number.isFinite(progress) ? progress : 0));
  const [animated] = useState(() => new Animated.Value(clamped));

  useEffect(() => {
    if (reducedMotion) {
      animated.setValue(clamped);
      return;
    }
    Animated.timing(animated, {
      toValue: clamped,
      duration: 380,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: false
    }).start();
  }, [animated, clamped, reducedMotion]);

  const width = animated.interpolate({
    inputRange: [0, 1],
    outputRange: ['0%', '100%']
  });

  return (
    <NeumorphicSurface variant="recessed" radiusSize={height / 2} style={[styles.track, { height }]}>
      <Animated.View
        style={{
          width,
          height: '100%',
          borderRadius: height / 2,
          backgroundColor: color ?? colors.primary
        }}
      />
    </NeumorphicSurface>
  );
}

const styles = StyleSheet.create({
  track: { width: '100%', overflow: 'hidden' }
});
