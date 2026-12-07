import {
  getInlineShoppingProductCompletion,
  SHOPPING_PRODUCT_NAME_MAX_LENGTH,
  type ShoppingProduct,
} from '@nestra/contracts';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';
import { Text, TextInput } from 'react-native-paper';

import { Button } from '@/components/button';
import { spacing, typography } from '@/theme/tokens';
import { useNestraTheme } from '@/theme/themes';

type AddShoppingProductFieldProps = {
  readonly addProductAction: string;
  readonly addProductLabel: string;
  readonly addProductPlaceholder: string;
  readonly canAddFreeText: boolean;
  readonly draftName: string;
  readonly isSubmitting: boolean;
  readonly onAddFreeText: () => void;
  readonly onChangeDraftName: (draftName: string) => void;
  readonly suggestions: readonly ShoppingProduct[];
};

export function AddShoppingProductField({
  addProductAction,
  addProductLabel,
  addProductPlaceholder,
  canAddFreeText,
  draftName,
  isSubmitting,
  onAddFreeText,
  onChangeDraftName,
  suggestions,
}: AddShoppingProductFieldProps) {
  const theme = useNestraTheme();
  const { t } = useTranslation('shopping');
  const inlineCompletion = getInlineShoppingProductCompletion(draftName, suggestions);

  function handleSubmitEditing() {
    if (inlineCompletion !== null) {
      onChangeDraftName(inlineCompletion.fullName);
      return;
    }

    onAddFreeText();
  }

  return (
    <View style={styles.container}>
      <View style={styles.inputShell}>
        {inlineCompletion !== null ? (
          <View pointerEvents="none" style={styles.ghostLayer}>
            <Text ellipsizeMode="tail" numberOfLines={1} style={styles.ghostLine}>
              <Text style={styles.ghostSpacer}>{draftName}</Text>
              <Text style={[styles.ghostLine, { color: theme.colors.onSurfaceVariant }]}>
                {inlineCompletion.ghostSuffix}
              </Text>
            </Text>
          </View>
        ) : null}
        <TextInput
          accessibilityHint={
            inlineCompletion === null
              ? undefined
              : t('inlineCompletionHint', { productName: inlineCompletion.fullName })
          }
          accessibilityLabel={addProductLabel}
          autoCapitalize="sentences"
          autoCorrect
          blurOnSubmit={false}
          contentStyle={styles.inputContent}
          disabled={isSubmitting}
          label={addProductLabel}
          maxLength={SHOPPING_PRODUCT_NAME_MAX_LENGTH}
          mode="outlined"
          onChangeText={onChangeDraftName}
          onSubmitEditing={handleSubmitEditing}
          placeholder={addProductPlaceholder}
          returnKeyType="done"
          style={[styles.input, { backgroundColor: theme.colors.surface }]}
          value={draftName}
        />
      </View>
      <Button
        isDisabled={!canAddFreeText}
        isLoading={isSubmitting}
        label={addProductAction}
        onPress={onAddFreeText}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: spacing.lg,
  },
  ghostLayer: {
    ...StyleSheet.absoluteFill,
    justifyContent: 'center',
    paddingBottom: spacing.md,
    paddingHorizontal: spacing.md,
    zIndex: 2,
  },
  ghostLine: {
    ...typography.body,
  },
  ghostSpacer: {
    opacity: 0,
  },
  input: {
    zIndex: 1,
  },
  inputContent: {
    paddingHorizontal: spacing.md,
  },
  inputShell: {
    position: 'relative',
  },
});
