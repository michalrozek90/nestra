import {
  findRememberedShoppingProductIdByDraftName,
  resolveShoppingProductAddition,
  toShoppingComparisonKey,
} from '@nestra/contracts';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';
import { Text } from 'react-native-paper';

import { Header } from '@/components/header';
import { spacing, typography } from '@/theme/tokens';
import { useNestraTheme } from '@/theme/themes';

import { useShoppingProductSuggestionsQuery } from '../api/use-shopping-queries';
import { AddShoppingProductField } from '../components/add-shopping-product-field';
import { getShoppingPresetErrorTranslationKey } from './shopping-preset-error';
import { useAddShoppingPresetProductMutation } from './use-shopping-preset-queries';

export function ShoppingPresetAddProductSection({
  userId,
  presetId,
  presetName,
  showHeader = true,
}: {
  readonly userId: string;
  readonly presetId: string;
  readonly presetName: string;
  readonly showHeader?: boolean;
}) {
  const { t } = useTranslation('shoppingPreset');
  const theme = useNestraTheme();
  const [draftName, setDraftName] = useState('');
  const suggestionQueryText = toShoppingComparisonKey(draftName);
  const suggestionsQuery = useShoppingProductSuggestionsQuery(suggestionQueryText);
  const addMutation = useAddShoppingPresetProductMutation(userId, presetId);
  const suggestions = suggestionsQuery.data ?? [];
  const canSubmit = !addMutation.isPending;

  function addResolvedItem() {
    const selectedProductId = findRememberedShoppingProductIdByDraftName(draftName, suggestions);
    const item = resolveShoppingProductAddition({ selectedProductId, draftName });

    if (item === null || !canSubmit) {
      return;
    }

    addMutation.mutate(item, {
      onSuccess: () => {
        setDraftName('');
      },
    });
  }

  const errorMessage =
    addMutation.isError === false && suggestionsQuery.isError === false
      ? null
      : addMutation.isError
        ? t(getShoppingPresetErrorTranslationKey(addMutation.error))
        : t('errors.suggestionsUnavailable');

  return (
    <View style={styles.content}>
      {showHeader ? (
        <Header description={t('addDescription')} title={t('emptyAddProduct')} />
      ) : null}
      <Text style={[styles.context, { color: theme.colors.onSurfaceVariant }]}>
        {t('addingToPreset', { presetName })}
      </Text>
      <AddShoppingProductField
        addProductAction={t('addProductAction')}
        addProductLabel={t('addProductLabel')}
        addProductPlaceholder={t('addProductPlaceholder')}
        canAddFreeText={
          canSubmit &&
          resolveShoppingProductAddition({ selectedProductId: null, draftName }) !== null
        }
        draftName={draftName}
        isSubmitting={addMutation.isPending}
        onAddFreeText={addResolvedItem}
        onChangeDraftName={setDraftName}
        suggestions={suggestions}
      />
      {errorMessage === null ? null : (
        <Text accessibilityRole="alert" style={{ color: theme.colors.error }}>
          {errorMessage}
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  content: {
    gap: spacing.md,
  },
  context: {
    ...typography.body,
  },
});
