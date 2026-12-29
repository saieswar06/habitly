import { useState } from 'react';
import { Animated, Pressable, StyleSheet } from 'react-native';
import { useReducedMotion } from '../../hooks/useReducedMotion';
import { useTheme } from '../../theme/ThemeProvider';
import { Icon } from './Icon';
import { NeumorphicSurface } from './NeumorphicSurface';

export interface IconButtonProps {
  icon: string;
  onPress: () => void;
  label: string;
  size?: number;
  color?: string;
  disabled?: boolean;
}

export function IconButton({ icon, onPress, label, size = 40, color, disabled = false }: IconButtonProps) {
  const { colors } = useTheme();
  const reducedMotion = useReducedMotion();
  const [scale] = useState(() => new Animated.Value(1));

  const animateTo = (value: number): void => {
    if (reducedMotion) return;
    Animated.spring(scale, {
      toValue: value,
      useNativeDriver: true,
      speed: 30,
      bounciness: 4
    }).start();
  };

  return (
    <Animated.View style={{ transform: [{ scale }], opacity: disabled ? 0.42 : 1 }}>
      <NeumorphicSurface
        variant="raised"
        radiusSize={size / 2}
        style={[styles.surface, { width: size, height: size, borderRadius: size / 2 }]}
      >
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={label}
          accessibilityState={{ disabled }}
          disabled={disabled}
          onPress={onPress}
          onPressIn={() => animateTo(0.92)}
          onPressOut={() => animateTo(1)}
          hitSlop={8}
          style={({ pressed }) => [styles.button, { opacity: pressed ? 0.78 : 1 }]}
        >
          <Icon name={icon} size={Math.round(size * 0.46)} color={color ?? colors.textPrimary} />
        </Pressable>
      </NeumorphicSurface>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  surface: { alignItems: 'center', justifyContent: 'center' },
  button: { width: '100%', height: '100%', alignItems: 'center', justifyContent: 'center' }
});
