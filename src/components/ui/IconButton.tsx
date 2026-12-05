import { Pressable, StyleSheet } from 'react-native';
import { useTheme } from '../../theme/ThemeProvider';
import { GlassSurface } from './GlassSurface';
import { Icon } from './Icon';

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

  return (
    <GlassSurface tone="elevated" style={[styles.surface, { width: size, height: size, borderRadius: size / 2 }]}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={label}
        accessibilityState={{ disabled }}
        disabled={disabled}
        onPress={onPress}
        hitSlop={8}
        style={({ pressed }) => [
          styles.button,
          {
            opacity: pressed ? 0.7 : disabled ? 0.4 : 1
          }
        ]}
      >
        <Icon name={icon} size={Math.round(size * 0.45)} color={color ?? colors.textPrimary} />
      </Pressable>
    </GlassSurface>
  );
}

const styles = StyleSheet.create({
  surface: { alignItems: 'center', justifyContent: 'center' },
  button: { width: '100%', height: '100%', alignItems: 'center', justifyContent: 'center' }
});
