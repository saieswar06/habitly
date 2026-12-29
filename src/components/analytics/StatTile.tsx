import { StyleSheet, View, type ViewProps } from 'react-native';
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
      <View style={styles.topRow}>
        <View style={[styles.dot, { backgroundColor: colors[tone] }]} />
        <AppText variant="caption" tone="textSecondary" numberOfLines={1} style={styles.label}>
          {label}
        </AppText>
      </View>
      <AppText variant="number" style={{ color: colors[tone] }}>
        {value}
      </AppText>
      {hint ? (
        <AppText variant="caption" tone="textMuted" numberOfLines={1}>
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
    gap: 4,
    padding: spacing.md,
    borderRadius: radius.md
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3
  },
  label: { flex: 1 }
});
