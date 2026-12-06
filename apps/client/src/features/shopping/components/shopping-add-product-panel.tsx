import { toShoppingComparisonKey, type ShoppingProduct } from '@nestra/contracts';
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
import { getShoppingAddControls, planShoppingProductAdd } from '../plan-shopping-product-add';
import { selectLatestShoppingList } from '../select-latest-shopping-list';
import { getShoppingAddErrorTranslationKey } from '../shopping-add-error';
import { AddShoppingProductField } from './add-shopping-product-field';

export function ShoppingAddProductPanel() {
  return (
    <Screen>
      <ShoppingAddProductSection />
    </Screen>
  );
}

type ShoppingAddProductTarget = {
  readonly id: string;
  readonly name: string;
};

export function ShoppingAddProductSection({
  fixedTargetList,
  showHeader = true,
}: {
  readonly fixedTargetList?: ShoppingAddProductTarget;
  readonly showHeader?: boolean;
} = {}) {
  const { t } = useTranslation('shopping');
  const theme = useNestraTheme();
  const [draftName, setDraftName] = useState('');
  const listsQuery = useShoppingListsQuery();
  const suggestionQueryText = toShoppingComparisonKey(draftName);
  const suggestionsQuery = useShoppingProductSuggestionsQuery(suggestionQueryText);
  const addItemMutation = useAddShoppingListItemMutation();
  const targetList =
    fixedTargetList ??
    (listsQuery.data === undefined ? null : selectLatestShoppingList(listsQuery.data));
  const suggestions = suggestionsQuery.data ?? [];
  const newListName = t('defaultListName');
  const addControls = getShoppingAddControls({
    listsReady: fixedTargetList !== undefined || listsQuery.isSuccess,
    isSubmitting: addItemMutation.isPending,
    draftName,
    existingListId: targetList?.id ?? null,
    newListName,
  });

  function addPlan(plan: NonNullable<typeof addControls.freeTextPlan>) {
    addItemMutation.mutate(plan, {
      onSuccess: () => {
        setDraftName('');
      },
    });
  }

  function addFreeText() {
    if (!addControls.canAddFreeText || addControls.freeTextPlan === null) {
      return;
    }

    addPlan(addControls.freeTextPlan);
  }

  function addSuggestion(productId: string) {
    if (!addControls.canSelectSuggestion) {
      return;
    }

    const selectedPlan = planShoppingProductAdd({
      selectedProductId: productId,
      draftName,
      existingListId: targetList?.id ?? null,
      newListName,
    });

    if (selectedPlan === null) {
      return;
    }

    addPlan(selectedPlan);
  }

  const errorMessage = getVisibleErrorMessage({
    addError: addItemMutation.isError ? addItemMutation.error : null,
    listsError: fixedTargetList === undefined && listsQuery.isError ? listsQuery.error : null,
    suggestionsError: suggestionsQuery.isError ? suggestionsQuery.error : null,
    translate: t,
  });

  return (
    <View style={styles.content}>
      {showHeader ? <Header description={t('addDescription')} title={t('title')} /> : null}
      {fixedTargetList === undefined && listsQuery.isPending ? (
        <Loader accessibilityLabel={t('loading')} />
      ) : (
        <>
          {fixedTargetList !== undefined || listsQuery.isSuccess ? (
            <Text style={[styles.listContext, { color: theme.colors.onSurfaceVariant }]}>
              {targetList === null
                ? t('addNoListDescription')
                : t('addingToList', { listName: targetList.name })}
            </Text>
          ) : null}
          <AddShoppingProductField
            addProductAction={t('addProductAction')}
            addProductLabel={t('addProductLabel')}
            addProductPlaceholder={t('addProductPlaceholder')}
            canAddFreeText={addControls.canAddFreeText}
            canSelectSuggestion={addControls.canSelectSuggestion}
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

  if (input.listsError !== null) {
    return input.translate(getShoppingAddErrorTranslationKey(input.listsError));
  }

  if (input.suggestionsError !== null) {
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
