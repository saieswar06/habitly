import { StyleSheet, type ViewProps } from 'react-native';
import { radius, spacing } from '../../theme/tokens';
import { GlassSurface } from './GlassSurface';
import { NeumorphicSurface, type NeumorphicVariant } from './NeumorphicSurface';

export interface CardProps extends ViewProps {
  variant?: NeumorphicVariant | 'glass';
}

export function Card({ variant = 'raised', style, children, ...rest }: CardProps) {
  if (variant === 'glass') {
    return (
      <GlassSurface {...rest} tone="card" intensity={38} style={[styles.card, style]}>
        {children}
      </GlassSurface>
    );
  }

  return (
    <NeumorphicSurface {...rest} variant={variant} radiusSize={radius.lg} style={[styles.card, style]}>
      {children}
    </NeumorphicSurface>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: radius.lg,
    padding: spacing.lg
  }
});
