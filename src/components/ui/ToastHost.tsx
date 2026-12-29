import { useEffect, useRef } from 'react';
import { Animated, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useReducedMotion } from '../../hooks/useReducedMotion';
import { useToastStore, type ToastTone } from '../../store/useToastStore';
import { useTheme } from '../../theme/ThemeProvider';
import { radius, spacing } from '../../theme/tokens';
import { withAlpha } from '../../utils/color';
import { AppText } from './AppText';
import { Icon } from './Icon';
import { NeumorphicSurface } from './NeumorphicSurface';

const TONE_ICON: Record<ToastTone, string> = {
  success: 'checkmark-circle',
  info: 'information-circle',
  warning: 'warning',
  error: 'alert-circle'
};

export function ToastHost() {
  const toast = useToastStore((state) => state.toast);
  const hide = useToastStore((state) => state.hide);
  const { colors, mode } = useTheme();
  const isDark = mode === 'dark';
  const insets = useSafeAreaInsets();
  const reducedMotion = useReducedMotion();

  const opacity = useRef(new Animated.Value(0)).current;
  const translateY = useRef(new Animated.Value(18)).current;

  useEffect(() => {
    if (!toast) {
      opacity.setValue(0);
      translateY.setValue(18);
      return;
    }
    if (reducedMotion) {
      opacity.setValue(1);
      translateY.setValue(0);
      return;
    }
    opacity.setValue(0);
    translateY.setValue(18);
    Animated.parallel([
      Animated.timing(opacity, { toValue: 1, duration: 180, useNativeDriver: true }),
      Animated.spring(translateY, { toValue: 0, speed: 24, bounciness: 5, useNativeDriver: true })
    ]).start();
  }, [toast, opacity, translateY, reducedMotion]);

  if (!toast) return null;

  const toneColor =
    toast.tone === 'success'
      ? colors.success
      : toast.tone === 'error'
        ? colors.error
        : toast.tone === 'warning'
          ? colors.warning
          : colors.primary;

  return (
    <View
      pointerEvents="box-none"
      style={[styles.host, { bottom: Math.max(insets.bottom, spacing.sm) + 82 }]}
    >
      <Animated.View style={{ opacity, transform: [{ translateY }] }}>
        <Pressable accessibilityRole="alert" onPress={hide}>
          <NeumorphicSurface
            variant="floating"
            radiusSize={radius.pill}
            style={[
              styles.pill,
              {
                backgroundColor: isDark ? colors.floating : colors.surface,
                borderColor: withAlpha(toneColor, isDark ? 0.36 : 0.24)
              }
            ]}
          >
            <View style={[styles.iconBadge, { backgroundColor: withAlpha(toneColor, 0.14) }]}>
              <Icon name={TONE_ICON[toast.tone]} size={16} color={toneColor} />
            </View>
            <AppText variant="label" numberOfLines={2} style={styles.message}>
              {toast.message}
            </AppText>
          </NeumorphicSurface>
        </Pressable>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  host: {
    position: 'absolute',
    left: spacing.lg,
    right: spacing.lg,
    alignItems: 'center',
    zIndex: 100
  },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    maxWidth: 380,
    paddingVertical: 10,
    paddingLeft: 10,
    paddingRight: spacing.lg,
    borderRadius: radius.pill,
    borderWidth: 1
  },
  iconBadge: {
    width: 26,
    height: 26,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center'
  },
  message: { flexShrink: 1 }
});
