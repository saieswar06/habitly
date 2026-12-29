import { Modal, Pressable, StyleSheet, View } from 'react-native';
import { useTheme } from '../../theme/ThemeProvider';
import { radius, spacing } from '../../theme/tokens';
import { AppText } from './AppText';
import { Button } from './Button';
import { Icon } from './Icon';
import { NeumorphicSurface } from './NeumorphicSurface';

export interface ConfirmDialogProps {
  visible: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  destructive?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmDialog({
  visible,
  title,
  message,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  destructive = false,
  onConfirm,
  onCancel
}: ConfirmDialogProps) {
  const { colors } = useTheme();

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onCancel}>
      <Pressable style={[styles.backdrop, { backgroundColor: colors.overlay }]} onPress={onCancel}>
        <Pressable style={styles.sheetPressable} onPress={(event) => event.stopPropagation()}>
          <NeumorphicSurface variant="floating" radiusSize={radius.xl} style={styles.sheet}>
            <View style={styles.sheetContent}>
              <AppText variant="title">{title}</AppText>
              <AppText variant="body" tone="textSecondary">
                {message}
              </AppText>
              <View style={styles.actions}>
                <View style={styles.action}>
                  <Button label={cancelLabel} variant="secondary" fullWidth onPress={onCancel} />
                </View>
                <View style={styles.action}>
                  {destructive ? (
                    <Pressable
                      accessibilityRole="button"
                      onPress={onConfirm}
                      style={({ pressed }) => [
                        styles.dangerButton,
                        { backgroundColor: colors.error, opacity: pressed ? 0.86 : 1 }
                      ]}
                    >
                      <Icon name="trash-outline" size={16} color="#FFFFFF" />
                      <AppText variant="label" style={styles.dangerLabel}>
                        {confirmLabel}
                      </AppText>
                    </Pressable>
                  ) : (
                    <Button label={confirmLabel} variant="primary" fullWidth onPress={onConfirm} />
                  )}
                </View>
              </View>
            </View>
          </NeumorphicSurface>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: spacing.xl },
  sheetPressable: { width: '100%', maxWidth: 400 },
  sheet: {
    width: '100%',
    borderRadius: radius.xl
  },
  sheetContent: { gap: spacing.sm, padding: spacing.xl },
  actions: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.md },
  action: { flex: 1 },
  dangerButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs + 2,
    paddingVertical: 14,
    paddingHorizontal: spacing.lg,
    borderRadius: radius.md
  },
  dangerLabel: { color: '#FFFFFF' }
});
