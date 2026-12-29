import { LinearGradient } from 'expo-linear-gradient';
import { Platform, StyleSheet, View, type ViewProps, type ViewStyle } from 'react-native';
import { useTheme } from '../../theme/ThemeProvider';
import { radius } from '../../theme/tokens';

export type NeumorphicVariant = 'raised' | 'recessed' | 'floating';

export interface NeumorphicSurfaceProps extends ViewProps {
  variant?: NeumorphicVariant;
  radiusSize?: number;
  selected?: boolean;
  accentColor?: string;
}

type WebShadowStyle = ViewStyle & {
  boxShadow?: string;
};

export function NeumorphicSurface({
  variant = 'raised',
  radiusSize = radius.lg,
  selected = false,
  accentColor,
  style,
  children,
  ...rest
}: NeumorphicSurfaceProps) {
  const { colors, mode } = useTheme();
  const isDark = mode === 'dark';

  const backgroundColor =
    variant === 'recessed'
      ? colors.recessed
      : variant === 'floating'
        ? colors.floating
        : colors.card;

  const topLeftBorder =
    variant === 'recessed' ? colors.shadowEdge : colors.highlightEdge;
  const bottomRightBorder =
    variant === 'recessed' ? colors.highlightEdge : colors.shadowEdge;

  const selectedBorder = selected
    ? {
        borderColor: accentColor ?? colors.primary,
        borderWidth: 1.5
      }
    : {
        borderTopColor: topLeftBorder,
        borderLeftColor: topLeftBorder,
        borderBottomColor: bottomRightBorder,
        borderRightColor: bottomRightBorder,
        borderWidth: 1
      };

  const nativeShadow: ViewStyle =
    variant === 'floating'
      ? {
          shadowColor: colors.shadowDark,
          shadowOpacity: isDark ? 0.45 : 0.14,
          shadowRadius: 18,
          shadowOffset: { width: 0, height: 10 },
          elevation: 6
        }
      : variant === 'raised'
        ? {
            shadowColor: colors.shadowDark,
            shadowOpacity: isDark ? 0.36 : 0.1,
            shadowRadius: 12,
            shadowOffset: { width: 4, height: 6 },
            elevation: 3
          }
        : {};

  const webShadow: WebShadowStyle =
    Platform.OS === 'web'
      ? {
          boxShadow:
            variant === 'recessed'
              ? `inset 2px 2px 6px ${colors.shadowDark}, inset -2px -2px 6px ${colors.shadowLight}`
              : variant === 'floating'
                ? `0 12px 28px ${colors.shadowDark}, -4px -4px 14px ${colors.shadowLight}`
                : `5px 5px 14px ${colors.shadowDark}, -5px -5px 14px ${colors.shadowLight}`
        }
      : {};

  return (
    <View
      {...rest}
      style={[
        styles.base,
        { backgroundColor, borderRadius: radiusSize },
        selectedBorder,
        nativeShadow,
        webShadow,
        style
      ]}
    >
      {variant === 'recessed' && Platform.OS !== 'web' ? (
        <LinearGradient
          pointerEvents="none"
          colors={[
            isDark ? 'rgba(0,0,0,0.22)' : 'rgba(0,0,0,0.05)',
            'transparent',
            isDark ? 'rgba(255,255,255,0.04)' : 'rgba(255,255,255,0.35)'
          ]}
          locations={[0, 0.45, 1]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={StyleSheet.absoluteFill}
        />
      ) : null}
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  base: {
    overflow: 'hidden'
  }
});
