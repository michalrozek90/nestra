import type { ShoppingPresetEntry } from '@nestra/contracts';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { FlatList, StyleSheet, useWindowDimensions, View } from 'react-native';
import { IconButton, Menu, Text } from 'react-native-paper';

import { Button } from '@/components/button';
import { EmptyState } from '@/components/empty-state';
import { Header } from '@/components/header';
import { PageLoader } from '@/components/page-loader';
import { Screen } from '@/components/screen';
import { spacing } from '@/theme/tokens';
import { useNestraTheme } from '@/theme/themes';

import {
  ShoppingListNameDialog,
  type ShoppingListDialogMode,
} from '../home/shopping-list-name-dialog';
import { useCreateShoppingListFromPreset } from '../home/use-shopping-home';
import { ShoppingProductEntryEditor } from '../components/shopping-product-entry-editor';
import { ShoppingProductRow } from '../components/shopping-product-row';
import {
  getShoppingProductRowItemLayout,
  nextShoppingListQuantity,
  type ShoppingQuantityDirection,
} from '../shopping-product-row-model';
import { isShoppingPresetMissing } from './preset-api';
import { displayOrderedPresetEntriesFromSnapshot } from './order-preset-entries';
import { getShoppingPresetErrorTranslationKey } from './shopping-preset-error';
import { ShoppingPresetAddProductSection } from './shopping-preset-add-section';
import {
  isShoppingPresetId,
  useShoppingPresetCatalogQuery,
  useShoppingPresetEntryEditor,
  useShoppingPresetEntryRemoval,
  useShoppingPresetHomeMutations,
  useShoppingPresetQuantityMutation,
  visiblePresetEntries,
} from './use-shopping-preset-queries';

type PresetNameEdit = {
  readonly entryId: string;
  readonly name: string;
  readonly quantity: number;
};

export function ShoppingPresetScreen({
  userId,
  presetId,
}: {
  readonly userId: string;
  readonly presetId: string;
}) {
  const { t } = useTranslation('shoppingPreset');
  const router = useRouter();
  const theme = useNestraTheme();
  const { fontScale } = useWindowDimensions();
  const catalogQuery = useShoppingPresetCatalogQuery(userId, presetId);
  const { deletePreset } = useShoppingPresetHomeMutations(userId);
  const createListFromPresetMutation = useCreateShoppingListFromPreset(userId);
  const { pendingRemovals, removeEntry } = useShoppingPresetEntryRemoval(userId, presetId);
  const { replaceMutation, changeQuantity } = useShoppingPresetQuantityMutation(userId, presetId);
  const editMutation = useShoppingPresetEntryEditor(userId, presetId);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [listDialog, setListDialog] = useState<Extract<
    ShoppingListDialogMode,
    { kind: 'createFromPreset' }
  > | null>(null);
  const [isAddingProduct, setIsAddingProduct] = useState(false);
  const [nameEdit, setNameEdit] = useState<PresetNameEdit | null>(null);
  const isPresetIdValid = isShoppingPresetId(presetId);
  const snapshot = catalogQuery.data;
  const preset = snapshot?.preset;
  const isMissing =
    !isPresetIdValid || (preset === undefined && isShoppingPresetMissing(catalogQuery.error));
  const showLoadFailure = preset === undefined && (catalogQuery.isError || !isPresetIdValid);
  const displayEntries =
    snapshot === undefined || preset === undefined
      ? []
      : displayOrderedPresetEntriesFromSnapshot(
          preset,
          snapshot.profiles.collection,
          snapshot.profiles.categories,
        );
  const visibleEntries =
    preset === undefined
      ? displayEntries
      : visiblePresetEntries(displayEntries, presetId, pendingRemovals);
  const isBusy = replaceMutation.isPending || editMutation.isPending;

  function leavePreset() {
    if (router.canGoBack()) {
      router.back();
      return;
    }

    router.dismissTo('/shopping');
  }

  function changeEntryQuantity(entry: ShoppingPresetEntry, direction: ShoppingQuantityDirection) {
    const quantity = nextShoppingListQuantity(entry.quantity, direction);

    if (quantity === null || isBusy) {
      return;
    }

    changeQuantity(entry.id, quantity);
  }

  function openEditor(entry: ShoppingPresetEntry) {
    if (isBusy) {
      return;
    }

    setNameEdit({ entryId: entry.id, name: entry.name, quantity: entry.quantity });
  }

  const errorMessage =
    replaceMutation.isError || editMutation.isError
      ? t(getShoppingPresetErrorTranslationKey(replaceMutation.error ?? editMutation.error))
      : catalogQuery.isError && preset === undefined
        ? t('loadError')
        : null;

  return (
    <Screen contentStyle={styles.screenContent} isScrollable={false}>
      <View style={styles.topBar}>
        <IconButton accessibilityLabel={t('back')} icon="arrow-left" onPress={leavePreset} />
        <View style={styles.title}>
          <Header title={preset?.name ?? t('orderTitle')} />
        </View>
        {preset ? (
          <Menu
            anchor={
              <IconButton
                accessibilityLabel={t('openPreset', { name: preset.name })}
                icon="dots-vertical"
                onPress={() => setIsMenuOpen(true)}
              />
            }
            onDismiss={() => setIsMenuOpen(false)}
            visible={isMenuOpen}
          >
            <Menu.Item
              leadingIcon="playlist-plus"
              onPress={() => {
                setIsMenuOpen(false);
                createListFromPresetMutation.reset();
                setListDialog({
                  kind: 'createFromPreset',
                  presetId: preset.id,
                  name: preset.name,
                });
              }}
              title={t('startListFromPreset')}
            />
            <Menu.Item
              leadingIcon="sort"
              onPress={() => {
                setIsMenuOpen(false);
                router.push({
                  pathname: '/shopping/presets/[presetId]/order',
                  params: { presetId: preset.id },
                });
              }}
              title={t('changeStoreOrder')}
            />
            <Menu.Item
              leadingIcon="delete"
              onPress={() => {
                setIsMenuOpen(false);
                deletePreset(preset);
                leavePreset();
              }}
              title={t('deletePreset')}
            />
          </Menu>
        ) : null}
      </View>
      {catalogQuery.isPending ? <PageLoader accessibilityLabel={t('loading')} /> : null}
      {showLoadFailure ? (
        <View style={styles.section}>
          <Text accessibilityRole="alert" style={{ color: theme.colors.error }}>
            {isMissing ? t('notFound') : t('loadError')}
          </Text>
          {isPresetIdValid ? (
            <Button
              isLoading={catalogQuery.isFetching}
              label={t('retry')}
              onPress={() => {
                void catalogQuery.refetch();
              }}
              variant="secondary"
            />
          ) : null}
        </View>
      ) : null}
      {preset && visibleEntries.length === 0 ? (
        <View style={styles.section}>
          {isAddingProduct ? (
            <ShoppingPresetAddProductSection
              presetId={preset.id}
              presetName={preset.name}
              showHeader={false}
              userId={userId}
            />
          ) : (
            <>
              <EmptyState description={t('emptyDescription')} title={t('emptyTitle')} />
              <Button label={t('emptyAddProduct')} onPress={() => setIsAddingProduct(true)} />
            </>
          )}
        </View>
      ) : null}
      {preset && visibleEntries.length > 0 ? (
        <FlatList
          data={[...visibleEntries]}
          getItemLayout={(data, index) => getShoppingProductRowItemLayout(fontScale, data, index)}
          keyExtractor={(item) => item.id}
          keyboardShouldPersistTaps="handled"
          ListFooterComponent={
            isAddingProduct ? (
              <View style={styles.footer}>
                <Button
                  label={t('cancel')}
                  onPress={() => setIsAddingProduct(false)}
                  variant="secondary"
                />
              </View>
            ) : (
              <View style={styles.footer}>
                <Button
                  label={t('emptyAddProduct')}
                  onPress={() => setIsAddingProduct(true)}
                  variant="secondary"
                />
              </View>
            )
          }
          ListHeaderComponent={
            isAddingProduct ? (
              <ShoppingPresetAddProductSection
                presetId={preset.id}
                presetName={preset.name}
                showHeader={false}
                userId={userId}
              />
            ) : null
          }
          renderItem={({ item }) => (
            <ShoppingProductRow
              interactionMode="edit"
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
              isBusy={isBusy}
              item={item}
              onDecrease={() => {
                changeEntryQuantity(item, 'decrement');
              }}
              onEdit={() => {
                openEditor(item);
              }}
              onIncrease={() => {
                changeEntryQuantity(item, 'increment');
              }}
              onPrimaryAction={() => {
                removeEntry(item);
              }}
              primaryActionLabel={t('removeProduct', { productName: item.name })}
              quantityLabel={String(item.quantity)}
            />
          )}
          style={styles.list}
        />
      ) : null}
      {errorMessage === null ? null : (
        <Text accessibilityRole="alert" style={{ color: theme.colors.error }}>
          {errorMessage}
        </Text>
      )}
      {listDialog ? (
        <ShoppingListNameDialog
          hasError={createListFromPresetMutation.isError}
          isSaving={createListFromPresetMutation.isPending}
          key={listDialog.presetId}
          mode={listDialog}
          onClose={() => {
            if (!createListFromPresetMutation.isPending) {
              setListDialog(null);
            }
          }}
          onSubmit={(command) => {
            if (command.kind !== 'createFromPreset') {
              return;
            }

            void createListFromPresetMutation
              .mutateAsync({ presetId: command.presetId, name: command.name })
              .then((list) => {
                setListDialog(null);
                router.push({ pathname: '/shopping/[listId]', params: { listId: list.id } });
              })
              .catch(() => undefined);
          }}
        />
      ) : null}
      {nameEdit === null ? null : (
        <ShoppingProductEntryEditor
          cancelLabel={t('cancel')}
          description={t('editDescription')}
          isSaving={editMutation.isPending}
          key={nameEdit.entryId}
          nameLabel={t('editNameLabel')}
          onDismiss={() => {
            setNameEdit(null);
          }}
          onSave={(name) => {
            const edit = nameEdit;
            setNameEdit(null);
            editMutation.mutate({
              entryId: edit.entryId,
              name,
              quantity: edit.quantity,
            });
          }}
          productName={nameEdit.name}
          saveLabel={t('save')}
          title={t('editTitle')}
          visible
        />
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  footer: {
    paddingTop: spacing.md,
  },
  list: {
    flex: 1,
    width: '100%',
  },
  screenContent: {
    flex: 1,
  },
  section: {
    gap: spacing.md,
  },
  title: {
    flex: 1,
  },
  topBar: {
    alignItems: 'center',
    flexDirection: 'row',
    marginHorizontal: -spacing.sm,
  },
});
