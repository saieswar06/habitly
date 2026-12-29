import { useState } from 'react';
import { Animated, Pressable, StyleSheet, type StyleProp, type ViewStyle } from 'react-native';
import { useReducedMotion } from '../../hooks/useReducedMotion';
import { useTheme } from '../../theme/ThemeProvider';
import { radius, spacing } from '../../theme/tokens';
import { AppText } from './AppText';
import { Icon } from './Icon';
import { NeumorphicSurface } from './NeumorphicSurface';

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger';

export interface ButtonProps {
  label: string;
  onPress: () => void;
  variant?: ButtonVariant;
  icon?: string;
  disabled?: boolean;
  compact?: boolean;
  fullWidth?: boolean;
  style?: StyleProp<ViewStyle>;
}

export function Button({
  label,
  onPress,
  variant = 'primary',
  icon,
  disabled = false,
  compact = false,
  fullWidth = false,
  style
}: ButtonProps) {
  const { colors } = useTheme();
  const reducedMotion = useReducedMotion();
  const [scale] = useState(() => new Animated.Value(1));

  const animateTo = (value: number): void => {
    if (reducedMotion) return;
    Animated.spring(scale, {
      toValue: value,
      useNativeDriver: true,
      speed: 28,
      bounciness: 4
    }).start();
  };

  const textColor =
    variant === 'primary' ? colors.onPrimary : variant === 'danger' ? colors.error : colors.textPrimary;

  const inner = (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      onPressIn={() => animateTo(0.975)}
      onPressOut={() => animateTo(1)}
      style={({ pressed }) => [
        styles.pressable,
        compact ? styles.compact : styles.regular,
        { opacity: pressed ? 0.88 : 1 }
      ]}
    >
      {icon ? <Icon name={icon} size={18} color={textColor} /> : null}
      <AppText variant="label" style={{ color: textColor }}>
        {label}
      </AppText>
    </Pressable>
  );

  const containerStyle: StyleProp<ViewStyle> = [
    fullWidth && styles.fullWidth,
    { opacity: disabled ? 0.45 : 1, transform: [{ scale }] }
  ];

  if (variant === 'primary') {
    return (
      <Animated.View style={containerStyle}>
        <NeumorphicSurface
          variant="floating"
          radiusSize={radius.md}
          style={[
            styles.primarySurface,
            {
              backgroundColor: colors.primary,
              borderTopColor: colors.highlightEdge,
              borderLeftColor: colors.highlightEdge,
              borderBottomColor: colors.primaryDeep,
              borderRightColor: colors.primaryDeep
            },
            style
          ]}
        >
          {inner}
        </NeumorphicSurface>
      </Animated.View>
    );
  }

  if (variant === 'secondary') {
    return (
      <Animated.View style={containerStyle}>
        <NeumorphicSurface variant="raised" radiusSize={radius.md} style={[styles.secondarySurface, style]}>
          {inner}
        </NeumorphicSurface>
      </Animated.View>
    );
  }

  return (
    <Animated.View
      style={[
        containerStyle,
        styles.flatBase,
        variant === 'danger' && {
          borderWidth: 1,
          borderColor: colors.error,
          backgroundColor: 'transparent'
        },
        style
      ]}
    >
      {inner}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  pressable: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm
  },
  primarySurface: {
    borderRadius: radius.md
  },
  secondarySurface: {
    borderRadius: radius.md
  },
  flatBase: {
    borderRadius: radius.md
  },
  regular: { paddingVertical: 14, paddingHorizontal: spacing.lg },
  compact: { paddingVertical: 9, paddingHorizontal: spacing.md },
  fullWidth: { alignSelf: 'stretch' }
});
