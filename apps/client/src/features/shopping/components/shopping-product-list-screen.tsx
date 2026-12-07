import type { ShoppingListItem, UpdateShoppingListItem } from '@nestra/contracts';
import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { FlatList, StyleSheet, useWindowDimensions, View } from 'react-native';
import { Text } from 'react-native-paper';

import { Button } from '@/components/button';
import { Header } from '@/components/header';
import { PageLoader } from '@/components/page-loader';
import { Screen } from '@/components/screen';
import { spacing } from '@/theme/tokens';
import { useNestraTheme } from '@/theme/themes';
import {
  useShoppingListQuery,
  useShoppingListItemRowActions,
  useShoppingListSummariesQuery,
  useUpdateShoppingListItemMutation,
} from '../api/use-shopping-list-queries';
import { visibleShoppingListItems } from '../home/shopping-home-state';
import { selectActiveShoppingList } from '../select-active-shopping-list';
import { getShoppingListErrorTranslationKey } from '../shopping-list-error';
import {
  getShoppingProductRowItemLayout,
  nextShoppingListQuantity,
  type ShoppingQuantityDirection,
} from '../shopping-product-row-model';
import type { ShoppingListInteractionMode } from '../shopping-list-interaction-mode';
import { ShoppingProductEntryEditor } from './shopping-product-entry-editor';
import { ShoppingAddProductSection } from './shopping-add-product-panel';
import { ShoppingListEmptyState } from './shopping-list-empty-state';
import { ShoppingListModeToggle } from './shopping-list-mode-toggle';
import { ShoppingProductRow } from './shopping-product-row';
import {
  shouldVirtualizeShoppingProductList,
  shoppingProductListSectionUsesFlexGrowth,
} from '../home/shopping-landing-layout';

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
  fixedListId,
  interactionMode: interactionModeProp,
  onInteractionModeChange,
}: {
  readonly layout: 'detail' | 'embedded' | 'standalone';
  readonly fixedListId?: string;
  readonly interactionMode?: ShoppingListInteractionMode;
  readonly onInteractionModeChange?: (mode: ShoppingListInteractionMode) => void;
}) {
  const { t } = useTranslation('shopping');
  const theme = useNestraTheme();
  const { fontScale } = useWindowDimensions();
  const usesFixedList = fixedListId !== undefined;
  const summariesQuery = useShoppingListSummariesQuery();
  const activeList = usesFixedList
    ? null
    : summariesQuery.data === undefined
      ? null
      : selectActiveShoppingList(summariesQuery.data);
  const resolvedListId = fixedListId ?? activeList?.id ?? null;
  const listQuery = useShoppingListQuery(resolvedListId);
  const updateMutation = useUpdateShoppingListItemMutation();
  const { pendingRemovals, purchaseItem, removeItemForEdit } = useShoppingListItemRowActions();
  const [internalInteractionMode, setInternalInteractionMode] =
    useState<ShoppingListInteractionMode>('shopping');
  const interactionMode = interactionModeProp ?? internalInteractionMode;
  const setInteractionMode = onInteractionModeChange ?? setInternalInteractionMode;
  const updateInFlightRef = useRef(false);
  const [nameEdit, setNameEdit] = useState<ShoppingProductNameEdit | null>(null);
  const [completionItemId, setCompletionItemId] = useState<string | null>(null);
  const [isAddingProduct, setIsAddingProduct] = useState(false);
  const items = listQuery.data?.items ?? [];
  const visibleItems =
    resolvedListId === null
      ? items
      : visibleShoppingListItems(items, resolvedListId, pendingRemovals);
  const pendingItemId = updateMutation.isPending
    ? (updateMutation.variables?.itemId ?? null)
    : null;

  useEffect(() => {
    if (!listQuery.isSuccess || resolvedListId === null || completionItemId !== null) {
      return;
    }

    if (items.length === 0 && interactionMode === 'shopping') {
      setInteractionMode('edit');
    }
  }, [
    completionItemId,
    interactionMode,
    items.length,
    listQuery.isSuccess,
    resolvedListId,
    setInteractionMode,
  ]);

  useEffect(() => {
    if (completionItemId === null || resolvedListId === null) {
      return;
    }

    const isCompletionRemovalPending = pendingRemovals.some(
      (removal) =>
        removal.kind === 'list-item' &&
        removal.containerId === resolvedListId &&
        removal.id === completionItemId,
    );
    const isCompletionItemStillSaved = items.some((item) => item.id === completionItemId);

    if (isCompletionItemStillSaved && !isCompletionRemovalPending) {
      setCompletionItemId(null);
    }
  }, [completionItemId, items, pendingRemovals, resolvedListId]);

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
    if (interactionMode !== 'edit') {
      return;
    }

    const quantity = nextShoppingListQuantity(item.quantity, direction);

    if (quantity === null) {
      return;
    }

    if (resolvedListId === null) {
      return;
    }

    runUpdate(resolvedListId, item.id, { quantity });
  }

  function openEditor(item: ShoppingListItem) {
    if (
      interactionMode !== 'edit' ||
      updateInFlightRef.current ||
      updateMutation.isPending ||
      resolvedListId === null
    ) {
      return;
    }

    setNameEdit({
      listId: resolvedListId,
      itemId: item.id,
      name: item.name,
    });
  }

  function completePurchase(item: ShoppingListItem) {
    if (resolvedListId === null || interactionMode !== 'shopping') {
      return;
    }

    if (visibleItems.length === 1 && visibleItems[0]?.id === item.id) {
      setCompletionItemId(item.id);
      setIsAddingProduct(false);
    }

    purchaseItem(resolvedListId, item);
  }

  function removeFromList(item: ShoppingListItem) {
    if (resolvedListId === null || interactionMode !== 'edit') {
      return;
    }

    removeItemForEdit(resolvedListId, item);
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
  const isLoading = usesFixedList
    ? listQuery.isPending && items.length === 0
    : summariesQuery.isPending ||
      (activeList !== null && listQuery.isPending && items.length === 0);
  const showSummariesLoadFailure =
    !usesFixedList &&
    summariesQuery.isError &&
    summariesQuery.data === undefined &&
    !updateMutation.isError;
  const showListLoadFailure =
    resolvedListId !== null &&
    listQuery.isError &&
    listQuery.data === undefined &&
    !updateMutation.isError;

  const showEmptyList = listQuery.isSuccess && resolvedListId !== null && visibleItems.length === 0;
  const showActiveListRows =
    !usesFixedList && summariesQuery.isSuccess && activeList === null ? false : listQuery.isSuccess;
  const showModeToggle = resolvedListId !== null;
  const modeHint = interactionMode === 'shopping' ? t('modeShoppingHint') : t('modeEditHint');
  const listDescription =
    interactionMode === 'shopping'
      ? t('listRowsShoppingDescription')
      : t('listRowsEditDescription');
  const listUsesFlexGrowth = shoppingProductListSectionUsesFlexGrowth(layout);
  const virtualizesProductList = shouldVirtualizeShoppingProductList(layout);

  function renderProductRow(item: ShoppingListItem) {
    return (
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
        interactionMode={interactionMode}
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
        onPrimaryAction={() => {
          if (interactionMode === 'edit') {
            removeFromList(item);
            return;
          }

          completePurchase(item);
        }}
        primaryActionLabel={
          interactionMode === 'edit'
            ? t('removeProduct', { productName: item.name })
            : t('purchaseProduct', { productName: item.name })
        }
        quantityLabel={t('quantityLabel', { quantity: item.quantity })}
      />
    );
  }

  return (
    <View style={[styles.section, listUsesFlexGrowth ? styles.sectionFlex : null]}>
      {layout === 'standalone' ? (
        <Header
          description={activeList === null ? t('description') : listDescription}
          title={t('title')}
        />
      ) : layout === 'embedded' && activeList !== null ? (
        <Header description={listDescription} title={activeList.name} />
      ) : null}
      {showModeToggle ? (
        <ShoppingListModeToggle
          editLabel={t('modeEdit')}
          hint={modeHint}
          mode={interactionMode}
          onModeChange={setInteractionMode}
          shoppingLabel={t('modeShopping')}
        />
      ) : null}
      {isLoading ? (
        <PageLoader accessibilityLabel={t('loading')} />
      ) : showEmptyList ? (
        listQuery.data ? (
          <View style={styles.emptyListContent}>
            {interactionMode === 'shopping' && completionItemId !== null ? (
              <ShoppingListEmptyState
                isCompleted
                listId={listQuery.data.id}
                listName={listQuery.data.name}
                onAddProduct={() => {
                  setInteractionMode('edit');
                  setIsAddingProduct(true);
                }}
              />
            ) : interactionMode === 'shopping' ? (
              <View style={styles.emptyListContent}>
                <Header
                  description={t('emptyListShoppingDescription')}
                  title={t('emptyListTitle')}
                />
                <Button
                  label={t('emptyListEnterEditMode')}
                  onPress={() => {
                    setInteractionMode('edit');
                  }}
                  variant="secondary"
                />
              </View>
            ) : (
              <>
                <ShoppingListEmptyState
                  isCompleted={false}
                  listId={listQuery.data.id}
                  listName={listQuery.data.name}
                  onAddProduct={() => {
                    setIsAddingProduct(true);
                  }}
                />
                {isAddingProduct ? (
                  <ShoppingAddProductSection
                    fixedTargetList={{ id: listQuery.data.id, name: listQuery.data.name }}
                    showHeader={false}
                  />
                ) : null}
              </>
            )}
          </View>
        ) : null
      ) : showActiveListRows && visibleItems.length > 0 ? (
        virtualizesProductList ? (
          <FlatList
            data={visibleItems}
            getItemLayout={(data, index) => getShoppingProductRowItemLayout(fontScale, data, index)}
            keyExtractor={(item) => item.id}
            keyboardShouldPersistTaps="handled"
            renderItem={({ item }) => renderProductRow(item)}
            style={[styles.list, listUsesFlexGrowth ? styles.listFlex : null]}
          />
        ) : (
          <View style={styles.embeddedList}>
            {visibleItems.map((item) => (
              <View key={item.id}>{renderProductRow(item)}</View>
            ))}
          </View>
        )
      ) : null}
      {interactionMode === 'edit' &&
      listQuery.data &&
      visibleItems.length > 0 &&
      !isAddingProduct ? (
        <Button
          label={t('addProductToList')}
          onPress={() => {
            setIsAddingProduct(true);
          }}
          variant="secondary"
        />
      ) : null}
      {interactionMode === 'edit' && isAddingProduct && listQuery.data ? (
        <ShoppingAddProductSection
          fixedTargetList={{ id: listQuery.data.id, name: listQuery.data.name }}
          showHeader={false}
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
  embeddedList: {
    width: '100%',
  },
  emptyListContent: {
    gap: spacing.xl,
  },
  errorBlock: {
    gap: spacing.sm,
  },
  list: {
    width: '100%',
  },
  listFlex: {
    flex: 1,
  },
  screenContent: {
    flex: 1,
  },
  section: {
    gap: spacing.md,
  },
  sectionFlex: {
    flex: 1,
  },
});
