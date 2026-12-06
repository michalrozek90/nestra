import type { ShoppingListItem, UpdateShoppingListItem } from '@nestra/contracts';
import { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { FlatList, StyleSheet, useWindowDimensions, View } from 'react-native';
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

type ShoppingProductNameEdit = {
  readonly listId: string;
  readonly itemId: string;
  readonly name: string;
};

export function ShoppingProductListScreen() {
  return (
    <Screen contentStyle={styles.screenContent} isScrollable={false}>
      <ShoppingProductListSection layout="standalone" />
    </Screen>
  );
}

export function ShoppingProductListSection({
  layout,
}: {
  readonly layout: 'embedded' | 'standalone';
}) {
  const { t } = useTranslation('shopping');
  const theme = useNestraTheme();
  const { fontScale } = useWindowDimensions();
  const summariesQuery = useShoppingListSummariesQuery();
  const activeList =
    summariesQuery.data === undefined ? null : selectActiveShoppingList(summariesQuery.data);
  const listQuery = useShoppingListQuery(activeList?.id ?? null);
  const updateMutation = useUpdateShoppingListItemMutation();
  const updateInFlightRef = useRef(false);
  const [nameEdit, setNameEdit] = useState<ShoppingProductNameEdit | null>(null);
  const items = listQuery.data?.items ?? [];
  const pendingItemId = updateMutation.isPending
    ? (updateMutation.variables?.itemId ?? null)
    : null;

  function runUpdate(listId: string, itemId: string, item: UpdateShoppingListItem) {
    if (updateInFlightRef.current || updateMutation.isPending) {
      return;
    }

    updateInFlightRef.current = true;
    updateMutation.mutate(
      { listId, itemId, item },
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

    if (activeList === null) {
      return;
    }

    runUpdate(activeList.id, item.id, { quantity });
  }

  function openEditor(item: ShoppingListItem) {
    if (updateInFlightRef.current || updateMutation.isPending || activeList === null) {
      return;
    }

    setNameEdit({
      listId: activeList.id,
      itemId: item.id,
      name: item.name,
    });
  }

  function retryVisibleError() {
    if (!updateMutation.isError) {
      void summariesQuery.refetch();
      void listQuery.refetch();
      return;
    }

    const failedUpdate = updateMutation.variables;
    runUpdate(failedUpdate.listId, failedUpdate.itemId, failedUpdate.item);
  }

  const errorMessage = getVisibleErrorMessage({
    listError: listQuery.isError ? listQuery.error : null,
    summariesError: summariesQuery.isError ? summariesQuery.error : null,
    updateError: updateMutation.isError ? updateMutation.error : null,
    translate: t,
  });
  const isLoading =
    summariesQuery.isPending || (activeList !== null && listQuery.isPending && items.length === 0);
  const showSummariesLoadFailure =
    summariesQuery.isError && summariesQuery.data === undefined && !updateMutation.isError;
  const showListLoadFailure =
    activeList !== null &&
    listQuery.isError &&
    listQuery.data === undefined &&
    !updateMutation.isError;

  return (
    <View style={styles.section}>
      {layout === 'standalone' ? (
        <Header
          description={activeList === null ? t('description') : activeList.name}
          title={t('title')}
        />
      ) : activeList !== null ? (
        <Header description={t('listRowsDescription')} title={activeList.name} />
      ) : null}
      {isLoading ? (
        <Loader accessibilityLabel={t('loading')} />
      ) : summariesQuery.isSuccess && activeList === null ? null : listQuery.isSuccess &&
        items.length === 0 ? (
        <EmptyState description={t('emptyListDescription')} title={t('emptyListTitle')} />
      ) : listQuery.isSuccess ? (
        <FlatList
          data={items}
          getItemLayout={(data, index) => getShoppingProductRowItemLayout(fontScale, data, index)}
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
      {errorMessage === null || (items.length > 0 && !updateMutation.isError) ? null : (
        <View style={styles.errorBlock}>
          <Text accessibilityRole="alert" style={{ color: theme.colors.error }}>
            {errorMessage}
          </Text>
          {showSummariesLoadFailure || showListLoadFailure || updateMutation.isError ? (
            <Button label={t('retry')} onPress={retryVisibleError} variant="secondary" />
          ) : null}
        </View>
      )}
      {nameEdit === null ? null : (
        <ShoppingProductEntryEditor
          cancelLabel={t('cancel')}
          description={t('editDescription')}
          isSaving={updateMutation.isPending}
          key={`${nameEdit.listId}:${nameEdit.itemId}`}
          nameLabel={t('editNameLabel')}
          onDismiss={() => {
            setNameEdit(null);
          }}
          onSave={(name) => {
            const edit = nameEdit;
            setNameEdit(null);
            runUpdate(edit.listId, edit.itemId, { name });
          }}
          productName={nameEdit.name}
          saveLabel={t('save')}
          title={t('editTitle')}
          visible
        />
      )}
    </View>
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
  section: {
    flex: 1,
    gap: spacing.md,
  },
});
