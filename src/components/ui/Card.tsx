import { StyleSheet, type ViewProps } from 'react-native';
import { useTheme } from '../../theme/ThemeProvider';
import { radius, spacing } from '../../theme/tokens';
import { GlassSurface } from './GlassSurface';

export function Card({ style, children, ...rest }: ViewProps) {
  const { mode } = useTheme();
  return (
    <GlassSurface
      {...rest}
      tone="card"
      intensity={mode === 'dark' ? 42 : 48}
      style={[
        styles.card,
        {
          shadowColor: '#000000',
          shadowOpacity: mode === 'dark' ? 0.22 : 0.12
        },
        style
      ]}
    >
      {children}
    </GlassSurface>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: radius.lg,
    padding: spacing.lg,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 8 },
    elevation: 2
  }
});
