import {
  resolveShoppingProductAddition,
  toShoppingComparisonKey,
  type ShoppingProduct,
} from '@nestra/contracts';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';
import { Text } from 'react-native-paper';

import { Header } from '@/components/header';
import { Loader } from '@/components/loader';
import { Screen } from '@/components/screen';
import { spacing, typography } from '@/theme/tokens';
import { useNestraTheme } from '@/theme/themes';
import {
  useAddShoppingListItemMutation,
  useShoppingListsQuery,
  useShoppingProductSuggestionsQuery,
} from '../api/use-shopping-queries';
import { selectLatestShoppingList } from '../select-latest-shopping-list';
import { getShoppingAddErrorTranslationKey } from '../shopping-add-error';
import { AddShoppingProductField } from './add-shopping-product-field';

export function ShoppingAddProductPanel() {
  const { t } = useTranslation('shopping');
  const theme = useNestraTheme();
  const [draftName, setDraftName] = useState('');
  const listsQuery = useShoppingListsQuery();
  const suggestionQueryText = toShoppingComparisonKey(draftName);
  const suggestionsQuery = useShoppingProductSuggestionsQuery(suggestionQueryText);
  const addItemMutation = useAddShoppingListItemMutation();
  const targetList =
    listsQuery.data === undefined ? null : selectLatestShoppingList(listsQuery.data);
  const suggestions = suggestionsQuery.data ?? [];
  const freeTextAddition = resolveShoppingProductAddition({
    selectedProductId: null,
    draftName,
  });
  const canChangeList = targetList !== null && !addItemMutation.isPending;

  function addItem(item: NonNullable<ReturnType<typeof resolveShoppingProductAddition>>) {
    if (targetList === null) {
      return;
    }

    addItemMutation.mutate(
      { listId: targetList.id, item },
      {
        onSuccess: () => {
          setDraftName('');
        },
      },
    );
  }

  function addFreeText() {
    if (freeTextAddition === null) {
      return;
    }

    addItem(freeTextAddition);
  }

  function addSuggestion(productId: string) {
    const selectedAddition = resolveShoppingProductAddition({
      selectedProductId: productId,
      draftName,
    });

    if (selectedAddition === null) {
      return;
    }

    addItem(selectedAddition);
  }

  const errorMessage = getVisibleErrorMessage({
    addError: addItemMutation.isError ? addItemMutation.error : null,
    listsError: listsQuery.isError ? listsQuery.error : null,
    suggestionsError: suggestionsQuery.isError ? suggestionsQuery.error : null,
    translate: t,
  });

  return (
    <Screen>
      <View style={styles.content}>
        <Header description={t('description')} title={t('title')} />
        {listsQuery.isPending ? (
          <Loader accessibilityLabel={t('loading')} />
        ) : (
          <>
            {listsQuery.isSuccess ? (
              <Text style={[styles.listContext, { color: theme.colors.onSurfaceVariant }]}>
                {targetList === null
                  ? t('noListDescription')
                  : t('addingToList', { listName: targetList.name })}
              </Text>
            ) : null}
            <AddShoppingProductField
              addProductAction={t('addProductAction')}
              addProductLabel={t('addProductLabel')}
              addProductPlaceholder={t('addProductPlaceholder')}
              canAddFreeText={canChangeList && freeTextAddition !== null}
              canSelectSuggestion={canChangeList}
              draftName={draftName}
              emptySuggestionsLabel={getEmptySuggestionsLabel(suggestionQueryText, suggestions, t)}
              isLoadingSuggestions={suggestionsQuery.isPending}
              isSubmitting={addItemMutation.isPending}
              onAddFreeText={addFreeText}
              onAddSuggestion={addSuggestion}
              onChangeDraftName={setDraftName}
              suggestionActionLabel={(productName) => t('suggestionAction', { productName })}
              suggestions={suggestions}
              suggestionsLabel={t('suggestionsLabel')}
            />
          </>
        )}
        {errorMessage === null ? null : (
          <Text accessibilityRole="alert" style={{ color: theme.colors.error }}>
            {errorMessage}
          </Text>
        )}
      </View>
    </Screen>
  );
}

function getEmptySuggestionsLabel(
  suggestionQueryText: string,
  suggestions: readonly ShoppingProduct[],
  translate: (key: 'noMatches' | 'noRememberedProducts') => string,
): string | null {
  if (suggestions.length > 0) {
    return null;
  }

  return suggestionQueryText.length === 0
    ? translate('noRememberedProducts')
    : translate('noMatches');
}

function getVisibleErrorMessage(input: {
  readonly addError: unknown;
  readonly listsError: unknown;
  readonly suggestionsError: unknown;
  readonly translate: (
    key: ReturnType<typeof getShoppingAddErrorTranslationKey> | 'errors.suggestionsUnavailable',
  ) => string;
}): string | null {
  if (input.addError !== null) {
    return input.translate(getShoppingAddErrorTranslationKey(input.addError));
  }

  if (input.listsError !== null || input.suggestionsError !== null) {
    return input.translate('errors.suggestionsUnavailable');
  }

  return null;
}

const styles = StyleSheet.create({
  content: {
    gap: spacing.xl,
  },
  listContext: {
    ...typography.body,
  },
});
