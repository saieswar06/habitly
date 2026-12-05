import { StyleSheet, type ViewProps } from 'react-native';
import { useTheme } from '../../theme/ThemeProvider';
import { radius, spacing } from '../../theme/tokens';
import { AppText } from '../ui/AppText';
import { Card } from '../ui/Card';

export type StatTone = 'primary' | 'success' | 'warning' | 'textPrimary';

export interface StatTileProps extends ViewProps {
  label: string;
  value: string;
  hint?: string;
  tone?: StatTone;
}

export function StatTile({ label, value, hint, tone = 'textPrimary', style, ...rest }: StatTileProps) {
  const { colors } = useTheme();

  return (
    <Card {...rest} style={[styles.tile, style]}>
      <AppText variant="number" style={{ color: colors[tone] }}>
        {value}
      </AppText>
      <AppText variant="caption" tone="textSecondary">
        {label}
      </AppText>
      {hint ? (
        <AppText variant="caption" tone="textMuted">
          {hint}
        </AppText>
      ) : null}
    </Card>
  );
}

const styles = StyleSheet.create({
  tile: {
    flexGrow: 1,
    flexBasis: '30%',
    gap: 2,
    padding: spacing.md,
    borderRadius: radius.md,
  }
});
