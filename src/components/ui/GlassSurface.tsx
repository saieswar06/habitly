import { createContext, useContext, type ComponentRef, type RefObject } from 'react';
import { BlurView } from 'expo-blur';
import { Platform, StyleSheet, View, type ViewProps, type ViewStyle } from 'react-native';
import { useTheme } from '../../theme/ThemeProvider';
import { radius } from '../../theme/tokens';

export const GlassBlurTargetContext = createContext<RefObject<ComponentRef<typeof View> | null> | null>(null);

export type GlassTone = 'surface' | 'card' | 'elevated';

export interface GlassSurfaceProps extends ViewProps {
  tone?: GlassTone;
  intensity?: number;
}

type WebGlassStyle = ViewStyle & {
  backdropFilter: string;
  WebkitBackdropFilter: string;
  boxShadow?: string;
};

export function GlassSurface({ tone = 'card', intensity, style, children, ...rest }: GlassSurfaceProps) {
  const { colors, mode } = useTheme();
  const blurTarget = useContext(GlassBlurTargetContext);
  const blurIntensity = Math.min(100, intensity ?? 38);
  const nativeBlurIntensity = Platform.OS === 'android' ? blurIntensity * 0.65 : blurIntensity;

  const surfaceStyle: ViewStyle = {
    borderTopColor: colors.highlightEdge,
    borderLeftColor: colors.highlightEdge,
    borderBottomColor: colors.shadowEdge,
    borderRightColor: colors.shadowEdge
  };

  if (Platform.OS === 'web') {
    const blurStyle: WebGlassStyle = {
      backgroundColor: colors.glassSurface[tone],
      backdropFilter: `saturate(155%) blur(${blurIntensity * 0.24}px)`,
      WebkitBackdropFilter: `saturate(155%) blur(${blurIntensity * 0.24}px)`,
      boxShadow: `4px 6px 16px ${colors.shadowDark}, -4px -4px 12px ${colors.shadowLight}`
    };

    return (
      <View {...rest} style={[styles.surface, surfaceStyle, blurStyle, style]}>
        {children}
      </View>
    );
  }

  return (
    <BlurView
      {...rest}
      intensity={nativeBlurIntensity}
      tint={
        mode === 'dark'
          ? 'systemUltraThinMaterialDark'
          : Platform.OS === 'ios'
            ? 'systemUltraThinMaterialLight'
            : 'systemUltraThinMaterial'
      }
      blurReductionFactor={Platform.OS === 'android' ? 0.8 : 2}
      blurTarget={Platform.OS === 'android' ? blurTarget ?? undefined : undefined}
      blurMethod={Platform.OS === 'android' && blurTarget ? 'dimezisBlurView' : 'none'}
      style={[
        styles.surface,
        surfaceStyle,
        { backgroundColor: colors.glassSurface[tone] },
        style
      ]}
    >
      {children}
    </BlurView>
  );
}

const styles = StyleSheet.create({
  surface: {
    borderRadius: radius.md,
    borderWidth: 1,
    overflow: 'hidden'
  }
});
