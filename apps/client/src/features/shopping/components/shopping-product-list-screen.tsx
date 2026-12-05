import type { ShoppingListItem } from '@nestra/contracts';
import { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { FlatList, StyleSheet, View } from 'react-native';
import { Text } from 'react-native-paper';

import { Button } from '@/components/button';
import { EmptyState } from '@/components/empty-state';
import { Header } from '@/components/header';
import { Loader } from '@/components/loader';
import { Screen } from '@/components/screen';
import { spacing } from '@/theme/tokens';
import { useNestraTheme } from '@/theme/themes';
import {
  useShoppingListQuery,
  useShoppingListSummariesQuery,
  useUpdateShoppingListItemMutation,
} from '../api/use-shopping-list-queries';
import { selectActiveShoppingList } from '../select-active-shopping-list';
import { getShoppingListErrorTranslationKey } from '../shopping-list-error';
import {
  getShoppingProductRowItemLayout,
  nextShoppingListQuantity,
  type ShoppingQuantityDirection,
} from '../shopping-product-row-model';
import { ShoppingProductEntryEditor } from './shopping-product-entry-editor';
import { ShoppingProductRow } from './shopping-product-row';

export function ShoppingProductListScreen() {
  const { t } = useTranslation('shopping');
  const theme = useNestraTheme();
  const summariesQuery = useShoppingListSummariesQuery();
  const activeList =
    summariesQuery.data === undefined ? null : selectActiveShoppingList(summariesQuery.data);
  const listQuery = useShoppingListQuery(activeList?.id ?? null);
  const updateMutation = useUpdateShoppingListItemMutation(activeList?.id ?? null);
  const updateInFlightRef = useRef(false);
  const [editingItem, setEditingItem] = useState<ShoppingListItem | null>(null);
  const items = listQuery.data?.items ?? [];
  const pendingItemId = updateMutation.isPending
    ? (updateMutation.variables?.itemId ?? null)
    : null;

  function runUpdate(
    itemId: string,
    item: { readonly quantity: number } | { readonly name: string },
  ) {
    if (updateInFlightRef.current || updateMutation.isPending || activeList === null) {
      return;
    }

    updateInFlightRef.current = true;
    updateMutation.mutate(
      { itemId, item },
      {
        onSettled: () => {
          updateInFlightRef.current = false;
        },
      },
    );
  }

  function changeQuantity(item: ShoppingListItem, direction: ShoppingQuantityDirection) {
    const quantity = nextShoppingListQuantity(item.quantity, direction);

    if (quantity === null) {
      return;
    }

    runUpdate(item.id, { quantity });
  }

  function openEditor(item: ShoppingListItem) {
    if (updateInFlightRef.current || updateMutation.isPending) {
      return;
    }

    setEditingItem(item);
  }

  const errorMessage = getVisibleErrorMessage({
    listError: listQuery.isError ? listQuery.error : null,
    summariesError: summariesQuery.isError ? summariesQuery.error : null,
    updateError: updateMutation.isError ? updateMutation.error : null,
    translate: t,
  });
  const isLoading =
    summariesQuery.isPending || (activeList !== null && listQuery.isPending && items.length === 0);

  return (
    <Screen contentStyle={styles.screenContent} isScrollable={false}>
      <Header
        description={activeList === null ? t('description') : activeList.name}
        title={t('title')}
      />
      {isLoading ? (
        <Loader accessibilityLabel={t('loading')} />
      ) : summariesQuery.isSuccess && activeList === null ? (
        <EmptyState description={t('noListDescription')} title={t('noListTitle')} />
      ) : listQuery.isSuccess && items.length === 0 ? (
        <EmptyState description={t('emptyListDescription')} title={t('emptyListTitle')} />
      ) : listQuery.isSuccess ? (
        <FlatList
          data={items}
          getItemLayout={getShoppingProductRowItemLayout}
          keyExtractor={(item) => item.id}
          keyboardShouldPersistTaps="handled"
          renderItem={({ item }) => (
            <ShoppingProductRow
              decreaseLabel={
                nextShoppingListQuantity(item.quantity, 'decrement') === null
                  ? t('decreaseUnavailable', { productName: item.name })
                  : t('decreaseQuantity', { productName: item.name })
              }
              editLabel={t('editProduct', { productName: item.name })}
              increaseLabel={
                nextShoppingListQuantity(item.quantity, 'increment') === null
                  ? t('increaseUnavailable', { productName: item.name })
                  : t('increaseQuantity', { productName: item.name })
              }
              isBusy={pendingItemId !== null}
              item={item}
              onDecrease={() => {
                changeQuantity(item, 'decrement');
              }}
              onEdit={() => {
                openEditor(item);
              }}
              onIncrease={() => {
                changeQuantity(item, 'increment');
              }}
              quantityLabel={t('quantityLabel', { quantity: item.quantity })}
            />
          )}
          style={styles.list}
        />
      ) : null}
      {errorMessage === null ? null : (
        <View style={styles.errorBlock}>
          <Text accessibilityRole="alert" style={{ color: theme.colors.error }}>
            {errorMessage}
          </Text>
          <Button
            label={t('retry')}
            onPress={() => {
              void summariesQuery.refetch();
              void listQuery.refetch();
            }}
            variant="secondary"
          />
        </View>
      )}
      {editingItem === null ? null : (
        <ShoppingProductEntryEditor
          cancelLabel={t('cancel')}
          description={t('editDescription')}
          isSaving={updateMutation.isPending}
          key={editingItem.id}
          nameLabel={t('editNameLabel')}
          onDismiss={() => {
            setEditingItem(null);
          }}
          onSave={(name) => {
            const itemId = editingItem.id;
            setEditingItem(null);
            runUpdate(itemId, { name });
          }}
          productName={editingItem.name}
          saveLabel={t('save')}
          title={t('editTitle')}
          visible
        />
      )}
    </Screen>
  );
}

function getVisibleErrorMessage(input: {
  readonly listError: unknown;
  readonly summariesError: unknown;
  readonly updateError: unknown;
  readonly translate: (key: ReturnType<typeof getShoppingListErrorTranslationKey>) => string;
}): string | null {
  if (input.updateError !== null) {
    return input.translate(getShoppingListErrorTranslationKey(input.updateError));
  }

  if (input.listError !== null) {
    return input.translate(getShoppingListErrorTranslationKey(input.listError));
  }

  if (input.summariesError !== null) {
    return input.translate(getShoppingListErrorTranslationKey(input.summariesError));
  }

  return null;
}

const styles = StyleSheet.create({
  errorBlock: {
    gap: spacing.sm,
  },
  list: {
    flex: 1,
    width: '100%',
  },
  screenContent: {
    flex: 1,
  },
});
