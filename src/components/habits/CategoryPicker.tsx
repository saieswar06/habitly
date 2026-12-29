import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { usePrefsStore } from '../../store/usePrefsStore';
import { HABIT_ICON_CATEGORIES, type Category, type CustomCategoryEntry, type HabitIcon } from '../../types';
import { useTheme } from '../../theme/ThemeProvider';
import { radius, spacing } from '../../theme/tokens';
import { withAlpha } from '../../utils/color';
import { MAX_CUSTOM_CATEGORIES, MAX_CATEGORY_LABEL_LENGTH, categoryOptions, validateCategoryLabel } from '../../utils/categories';
import { AppText } from '../ui/AppText';
import { Icon } from '../ui/Icon';
import { ConfirmDialog } from '../ui/ConfirmDialog';
import { PromptDialog } from '../ui/PromptDialog';

const ICON_CHOICES: HabitIcon[] = Array.from(new Set(HABIT_ICON_CATEGORIES.flatMap((group) => group.icons)));

export interface CategoryPickerProps {
  value: Category | null;
  onChange: (category: Category) => void;
  color?: string;
}

export function CategoryPicker({ value, onChange, color }: CategoryPickerProps) {
  const { colors } = useTheme();
  const customCategories = usePrefsStore((state) => state.prefs.customCategories);
  const addCustomCategory = usePrefsStore((state) => state.addCustomCategory);
  const removeCustomCategory = usePrefsStore((state) => state.removeCustomCategory);
  const accent = color ?? colors.primary;
  const [creating, setCreating] = useState(false);
  const [draftIcon, setDraftIcon] = useState<HabitIcon>('sparkles');
  const [deleting, setDeleting] = useState<string | null>(null);

  const options = categoryOptions(customCategories);
  const atLimit = customCategories.length >= MAX_CUSTOM_CATEGORIES;

  const create = (input: string): void => {
    const { label } = validateCategoryLabel(input, customCategories);
    if (!label) return;
    const entry: CustomCategoryEntry = { label, icon: draftIcon };
    addCustomCategory(entry);
    onChange(label);
    setCreating(false);
  };

  const confirmDelete = (): void => {
    if (!deleting) return;
    removeCustomCategory(deleting);
    if (value === deleting) onChange('fitness');
    setDeleting(null);
  };

  return (
    <View style={styles.wrapper}>
      <AppText variant="heading">Category</AppText>
      <View style={styles.chips}>
        {options.map((option) => {
          const selected = value === option.value;
          const deletable = option.custom;
          return (
            <View key={`${option.custom ? 'custom' : 'built-in'}-${option.value}`} style={styles.chipWrap}>
              <Pressable
                accessibilityRole="button"
                accessibilityState={{ selected }}
                onPress={() => onChange(option.value)}
                style={({ pressed }) => [
                  styles.chip,
                  selected
                    ? {
                        backgroundColor: withAlpha(accent, 0.16),
                        borderTopColor: accent,
                        borderLeftColor: accent,
                        borderBottomColor: accent,
                        borderRightColor: accent
                      }
                    : {
                        backgroundColor: colors.elevated,
                        borderTopColor: colors.highlightEdge,
                        borderLeftColor: colors.highlightEdge,
                        borderBottomColor: colors.shadowEdge,
                        borderRightColor: colors.shadowEdge
                      },
                  { opacity: pressed ? 0.84 : 1 }
                ]}
              >
                <Icon name={option.icon} size={14} color={selected ? accent : colors.textSecondary} />
                <AppText variant="label" style={{ color: selected ? accent : colors.textSecondary }}>
                  {option.label}
                </AppText>
              </Pressable>
              {deletable ? (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`Delete category ${option.label}`}
                  hitSlop={6}
                  onPress={() => setDeleting(option.value as string)}
                  style={({ pressed }) => [
                    styles.deleteBadge,
                    {
                      backgroundColor: colors.elevated,
                      borderTopColor: colors.shadowEdge,
                      borderLeftColor: colors.shadowEdge,
                      borderBottomColor: colors.highlightEdge,
                      borderRightColor: colors.highlightEdge
                    },
                    { opacity: pressed ? 0.6 : 1 }
                  ]}
                >
                  <Icon name="close" size={10} color={colors.textMuted} />
                </Pressable>
              ) : null}
            </View>
          );
        })}
        {atLimit ? null : (
          <Pressable
            accessibilityRole="button"
            onPress={() => {
              setDraftIcon('sparkles');
              setCreating(true);
            }}
            style={({ pressed }) => [
              styles.chip,
              {
                backgroundColor: colors.elevated,
                borderTopColor: colors.highlightEdge,
                borderLeftColor: colors.highlightEdge,
                borderBottomColor: colors.shadowEdge,
                borderRightColor: colors.shadowEdge
              },
              { opacity: pressed ? 0.84 : 1 }
            ]}
          >
            <Icon name="add" size={14} color={colors.textSecondary} />
            <AppText variant="label" style={{ color: colors.textSecondary }}>
              New
            </AppText>
          </Pressable>
        )}
      </View>

      <PromptDialog
        visible={creating}
        title="New category"
        message="Pick an icon that matches it."
        placeholder="Music"
        confirmLabel="Create"
        maxLength={MAX_CATEGORY_LABEL_LENGTH}
        validate={(input) => validateCategoryLabel(input, customCategories).error}
        onSubmit={create}
        onCancel={() => setCreating(false)}
      >
        <View style={styles.iconGrid}>
          {ICON_CHOICES.map((icon, idx) => (
            <Pressable
              key={`${icon}-${idx}`}
              accessibilityRole="button"
              accessibilityLabel={`Icon ${icon.replace(/-/g, ' ')}`}
              accessibilityState={{ selected: draftIcon === icon }}
              onPress={() => setDraftIcon(icon)}
              style={[
                styles.iconCell,
                draftIcon === icon
                  ? {
                      backgroundColor: withAlpha(accent, 0.18),
                      borderTopColor: accent,
                      borderLeftColor: accent,
                      borderBottomColor: accent,
                      borderRightColor: accent
                    }
                  : {
                      backgroundColor: colors.recessed,
                      borderTopColor: colors.shadowEdge,
                      borderLeftColor: colors.shadowEdge,
                      borderBottomColor: colors.highlightEdge,
                      borderRightColor: colors.highlightEdge
                    }
              ]}
            >
              <Icon name={icon} size={17} color={draftIcon === icon ? accent : colors.textSecondary} />
            </Pressable>
          ))}
        </View>
      </PromptDialog>

      <ConfirmDialog
        visible={deleting !== null}
        title="Delete category?"
        message={deleting ? `${deleting} will be removed from this device. Habits using it keep the name.` : ''}
        confirmLabel="Delete"
        destructive
        onConfirm={confirmDelete}
        onCancel={() => setDeleting(null)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: { gap: spacing.md },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  chipWrap: { position: 'relative' },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 8,
    paddingHorizontal: spacing.md,
    borderRadius: radius.pill,
    borderWidth: 1
  },
  deleteBadge: {
    position: 'absolute',
    top: -5,
    right: -5,
    width: 17,
    height: 17,
    borderRadius: 999,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center'
  },
  iconGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
    marginTop: spacing.sm
  },
  iconCell: {
    width: 40,
    height: 40,
    borderRadius: radius.sm + 2,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center'
  }
});
