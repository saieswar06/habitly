import { StyleSheet, View } from 'react-native';
import { useTheme } from '../../theme/ThemeProvider';
import { radius, spacing } from '../../theme/tokens';
import { AppText } from './AppText';
import { Button } from './Button';
import { Icon } from './Icon';

export interface EmptyStateProps {
  icon?: string;
  emoji?: string;
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
}

export function EmptyState({ icon, emoji, title, description, actionLabel, onAction }: EmptyStateProps) {
  const { colors } = useTheme();

  return (
    <View style={styles.wrapper}>
      <View style={[styles.iconWrap, { backgroundColor: colors.primarySoft }]}>
        {emoji ? (
          <AppText style={styles.emoji}>{emoji}</AppText>
        ) : (
          <Icon name={icon ?? 'sparkles'} size={26} color={colors.primary} />
        )}
      </View>
      <AppText variant="heading" style={styles.centered}>
        {title}
      </AppText>
      <AppText variant="body" tone="textSecondary" style={styles.centered}>
        {description}
      </AppText>
      {actionLabel && onAction ? <Button label={actionLabel} onPress={onAction} compact style={styles.action} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: { alignItems: 'center', gap: spacing.sm, paddingVertical: spacing.xxl, paddingHorizontal: spacing.lg },
  iconWrap: {
    width: 56,
    height: 56,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.xs
  },
  emoji: { fontSize: 28, lineHeight: 34 },
  centered: { textAlign: 'center' },
  action: { marginTop: spacing.md }
});
