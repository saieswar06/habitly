import { useEffect, useState } from 'react';
import { Modal, Pressable, StyleSheet, View } from 'react-native';
import { useTheme } from '../../theme/ThemeProvider';
import { radius, spacing } from '../../theme/tokens';
import { AppText } from './AppText';
import { Button } from './Button';
import { Field } from './Field';
import { GlassSurface } from './GlassSurface';

export interface PromptDialogProps {
  visible: boolean;
  title: string;
  message?: string;
  placeholder?: string;
  confirmLabel?: string;
  maxLength?: number;
  validate?: (value: string) => string | null;
  onSubmit: (value: string) => void;
  onCancel: () => void;
}

export function PromptDialog({
  visible,
  title,
  message,
  placeholder,
  confirmLabel = 'Save',
  maxLength = 32,
  validate,
  onSubmit,
  onCancel
}: PromptDialogProps) {
  const { colors, mode } = useTheme();
  const [value, setValue] = useState('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!visible) return;
    setValue('');
    setError(null);
  }, [visible]);

  const submit = (): void => {
    const problem = validate ? validate(value) : value.trim().length === 0 ? 'Add a value first.' : null;
    if (problem) {
      setError(problem);
      return;
    }
    onSubmit(value.trim().replace(/\s+/g, ' '));
  };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onCancel}>
      <Pressable style={[styles.backdrop, { backgroundColor: colors.overlay }]} onPress={onCancel}>
        <Pressable style={styles.sheetPressable} onPress={(event) => event.stopPropagation()}>
          <GlassSurface tone="card" intensity={mode === 'dark' ? 42 : 48} style={styles.sheet}>
            <View style={styles.sheetContent}>
              <AppText variant="title">{title}</AppText>
              {message ? (
                <AppText variant="body" tone="textSecondary">
                  {message}
                </AppText>
              ) : null}
              <Field
                value={value}
                onChangeText={(next) => {
                  setValue(next);
                  if (error) setError(null);
                }}
                placeholder={placeholder}
                maxLength={maxLength}
                autoFocus
                returnKeyType="done"
                onSubmitEditing={submit}
              />
              {error ? (
                <AppText variant="caption" tone="error">
                  {error}
                </AppText>
              ) : null}
              <View style={styles.actions}>
                <Button label="Cancel" variant="secondary" onPress={onCancel} style={styles.action} />
                <Button label={confirmLabel} onPress={submit} style={styles.action} />
              </View>
            </View>
          </GlassSurface>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: spacing.xl },
  sheetPressable: { width: '100%', maxWidth: 420 },
  sheet: {
    width: '100%',
    borderRadius: radius.lg
  },
  sheetContent: { gap: spacing.sm, padding: spacing.xl },
  actions: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.md },
  action: { flex: 1 }
});
