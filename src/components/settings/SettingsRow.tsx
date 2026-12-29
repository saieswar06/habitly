import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useTheme } from '../../theme/ThemeProvider';
import { radius, spacing } from '../../theme/tokens';
import { AppText } from '../ui/AppText';
import { NeumorphicSurface } from '../ui/NeumorphicSurface';
import { Icon } from '../ui/Icon';

export interface SettingsRowProps {
  label: string;
  description?: string;
  icon?: string;
  right?: ReactNode;
  onPress?: () => void;
  destructive?: boolean;
}

export function SettingsRow({ label, description, icon, right, onPress, destructive = false }: SettingsRowProps) {
  const { colors } = useTheme();
  const tint = destructive ? colors.error : colors.textPrimary;

  const content = (
    <>
      {icon ? (
        <NeumorphicSurface variant="recessed" radiusSize={radius.sm} style={styles.iconWrap}>
          <Icon name={icon} size={17} color={destructive ? colors.error : colors.textSecondary} />
        </NeumorphicSurface>
      ) : null}
      <View style={styles.copy}>
        <AppText variant="bodyStrong" style={{ color: tint }}>
          {label}
        </AppText>
        {description ? (
          <AppText variant="caption" tone="textMuted">
            {description}
          </AppText>
        ) : null}
      </View>
      {right}
    </>
  );

  if (!onPress) {
    return <View style={styles.row}>{content}</View>;
  }

  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [styles.row, { opacity: pressed ? 0.7 : 1 }]}
    >
      {content}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingVertical: spacing.md },
  iconWrap: { width: 34, height: 34, borderRadius: radius.sm, alignItems: 'center', justifyContent: 'center' },
  copy: { flex: 1, gap: 2 }
});
