import { SHOPPING_PRODUCT_NAME_MAX_LENGTH, type ShoppingProduct } from '@nestra/contracts';
import { Pressable, StyleSheet, View } from 'react-native';
import { Text, TextInput } from 'react-native-paper';

import { Button } from '@/components/button';
import { radii, spacing, typography } from '@/theme/tokens';
import { useNestraTheme } from '@/theme/themes';

type AddShoppingProductFieldProps = {
  readonly draftName: string;
  readonly suggestions: readonly ShoppingProduct[];
  readonly isLoadingSuggestions: boolean;
  readonly isSubmitting: boolean;
  readonly canAddFreeText: boolean;
  readonly canSelectSuggestion: boolean;
  readonly suggestionsLabel: string;
  readonly emptySuggestionsLabel: string | null;
  readonly addProductLabel: string;
  readonly addProductPlaceholder: string;
  readonly addProductAction: string;
  readonly suggestionActionLabel: (productName: string) => string;
  readonly onChangeDraftName: (draftName: string) => void;
  readonly onAddFreeText: () => void;
  readonly onAddSuggestion: (productId: string) => void;
};

export function AddShoppingProductField({
  draftName,
  suggestions,
  isLoadingSuggestions,
  isSubmitting,
  canAddFreeText,
  canSelectSuggestion,
  suggestionsLabel,
  emptySuggestionsLabel,
  addProductLabel,
  addProductPlaceholder,
  addProductAction,
  suggestionActionLabel,
  onChangeDraftName,
  onAddFreeText,
  onAddSuggestion,
}: AddShoppingProductFieldProps) {
  const theme = useNestraTheme();

  return (
    <View style={styles.container}>
      <TextInput
        accessibilityLabel={addProductLabel}
        autoCapitalize="sentences"
        autoCorrect
        disabled={isSubmitting}
        label={addProductLabel}
        maxLength={SHOPPING_PRODUCT_NAME_MAX_LENGTH}
        mode="outlined"
        onChangeText={onChangeDraftName}
        onSubmitEditing={onAddFreeText}
        placeholder={addProductPlaceholder}
        returnKeyType="done"
        value={draftName}
      />
      <Button
        isDisabled={!canAddFreeText}
        isLoading={isSubmitting}
        label={addProductAction}
        onPress={onAddFreeText}
      />
      <View accessibilityLabel={suggestionsLabel} style={styles.suggestions}>
        <Text style={[styles.suggestionsLabel, { color: theme.colors.onSurfaceVariant }]}>
          {suggestionsLabel}
        </Text>
        {isLoadingSuggestions ? null : suggestions.length === 0 &&
          emptySuggestionsLabel !== null ? (
          <Text style={[styles.emptySuggestions, { color: theme.colors.onSurfaceVariant }]}>
            {emptySuggestionsLabel}
          </Text>
        ) : (
          suggestions.map((product) => (
            <Pressable
              accessibilityLabel={suggestionActionLabel(product.name)}
              accessibilityRole="button"
              disabled={!canSelectSuggestion}
              key={product.id}
              onPress={() => {
                onAddSuggestion(product.id);
              }}
              style={({ pressed }) => [
                styles.suggestion,
                {
                  backgroundColor: pressed ? theme.colors.surfaceVariant : theme.colors.surface,
                  borderColor: theme.colors.outlineVariant,
                  opacity: canSelectSuggestion ? 1 : 0.5,
                },
              ]}
            >
              <Text numberOfLines={1} style={styles.suggestionName}>
                {product.name}
              </Text>
            </Pressable>
          ))
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: spacing.lg,
  },
  emptySuggestions: {
    ...typography.body,
  },
  suggestion: {
    borderRadius: radii.md,
    borderWidth: StyleSheet.hairlineWidth,
    justifyContent: 'center',
    minHeight: 48,
    paddingHorizontal: spacing.lg,
  },
  suggestionName: {
    ...typography.body,
  },
  suggestions: {
    gap: spacing.sm,
  },
  suggestionsLabel: {
    ...typography.sectionTitle,
  },
});
