import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { usePrefsStore } from '../../store/usePrefsStore';
import { spacing } from '../../theme/tokens';
import type { Category } from '../../types';
import {
  MAX_CUSTOM_CATEGORIES,
  MAX_CATEGORY_LABEL_LENGTH,
  categoryOptions,
  validateCategoryLabel
} from '../../utils/categories';
import { AppText } from '../ui/AppText';
import { Chip } from '../ui/Chip';
import { PromptDialog } from '../ui/PromptDialog';

export interface CategoryPickerProps {
  value: Category;
  onChange: (category: Category) => void;
  color?: string;
}

export function CategoryPicker({ value, onChange, color }: CategoryPickerProps) {
  const customCategories = usePrefsStore((state) => state.prefs.customCategories);
  const addCustomCategory = usePrefsStore((state) => state.addCustomCategory);
  const [creating, setCreating] = useState(false);

  const options = categoryOptions(customCategories);
  const atLimit = customCategories.length >= MAX_CUSTOM_CATEGORIES;

  const create = (input: string): void => {
    const { label } = validateCategoryLabel(input, customCategories);
    if (!label) return;
    addCustomCategory(label);
    onChange(label);
    setCreating(false);
  };

  return (
    <View style={styles.wrapper}>
      <AppText variant="heading">Category</AppText>
      <View style={styles.chips}>
        {options.map((option) => (
          <Chip
            key={`${option.custom ? 'custom' : 'built-in'}-${option.value}`}
            label={option.label}
            selected={value === option.value}
            color={color}
            onPress={() => onChange(option.value)}
          />
        ))}
        {atLimit ? null : (
          <Chip
            label="New"
            icon="add"
            color={color}
            onPress={() => {
              setCreating(true);
            }}
          />
        )}
      </View>
      <AppText variant="caption" tone="textMuted">
        {atLimit
          ? `You have reached ${MAX_CUSTOM_CATEGORIES} custom categories. Remove one in Settings to add another.`
          : 'Custom categories live only on this device and can be reused by any habit.'}
      </AppText>

      <PromptDialog
        visible={creating}
        title="New category"
        message="Name a category that fits your life, like Music or Parenting."
        placeholder="Music"
        confirmLabel="Create"
        maxLength={MAX_CATEGORY_LABEL_LENGTH}
        validate={(input) => validateCategoryLabel(input, customCategories).error}
        onSubmit={create}
        onCancel={() => setCreating(false)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: { gap: spacing.md },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm }
});
