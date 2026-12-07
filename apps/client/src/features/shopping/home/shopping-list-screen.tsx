import { SHOPPING_PRESET_ENTRY_LIMIT } from '@nestra/contracts';
import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';
import { IconButton, Menu, Text } from 'react-native-paper';

import { Button } from '@/components/button';
import { Header } from '@/components/header';
import { PageLoader } from '@/components/page-loader';
import { Screen } from '@/components/screen';
import { spacing } from '@/theme/tokens';
import { useNestraTheme } from '@/theme/themes';

import { useActiveShoppingListSelection } from '../active-shopping-list';
import { getShoppingPresetErrorTranslationKey } from '../presets/shopping-preset-error';
import {
  ShoppingPresetNameDialog,
  type ShoppingPresetCommand,
} from '../presets/shopping-preset-name-dialog';
import { useSaveShoppingListAsPresetMutation } from '../presets/use-shopping-preset-queries';
import { ShoppingProductListSection } from '../components/shopping-product-list-screen';
import type { ShoppingListInteractionMode } from '../shopping-list-interaction-mode';
import { isShoppingListMissing } from './shopping-home-api';
import { ShoppingListNameDialog } from './shopping-list-name-dialog';
import { useShoppingList } from './use-shopping-home';

export function ShoppingListScreen({
  userId,
  listId,
}: {
  readonly userId: string;
  readonly listId: string;
}) {
  const { t } = useTranslation('shoppingHome');
  const { t: tPreset } = useTranslation('shoppingPreset');
  const router = useRouter();
  const theme = useNestraTheme();
  const { listQuery, isListIdValid, mutation, runCommand, deleteList } = useShoppingList(
    userId,
    listId,
  );
  const { selectList } = useActiveShoppingListSelection();
  const openedListId = listQuery.data?.id;

  useEffect(() => {
    if (openedListId !== undefined) {
      selectList(openedListId);
    }
  }, [openedListId, selectList]);
  const saveListAsPresetMutation = useSaveShoppingListAsPresetMutation(userId);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isRenaming, setIsRenaming] = useState(false);
  const [isSavingAsPreset, setIsSavingAsPreset] = useState(false);
  const [saveAsPresetErrorMessage, setSaveAsPresetErrorMessage] = useState<string | undefined>();
  const [interactionMode, setInteractionMode] = useState<ShoppingListInteractionMode>('shopping');
  const list = listQuery.data;
  const isMissing =
    !isListIdValid || (list === undefined && isShoppingListMissing(listQuery.error));
  const showLoadFailure = !list && (listQuery.isError || !isListIdValid);
  const saveAsPresetDialogErrorMessage =
    saveAsPresetErrorMessage ??
    (saveListAsPresetMutation.isError
      ? tPreset(getShoppingPresetErrorTranslationKey(saveListAsPresetMutation.error))
      : undefined);

  function leaveList() {
    if (router.canGoBack()) {
      router.back();
      return;
    }

    router.dismissTo('/shopping');
  }

  return (
    <Screen contentStyle={styles.screenContent} isScrollable={false}>
      <View style={styles.topBar}>
        <IconButton accessibilityLabel={t('back')} icon="arrow-left" onPress={leaveList} />
        <View style={styles.title}>
          <Header title={list?.name ?? t('title')} />
        </View>
        {list ? (
          <Menu
            anchor={
              <IconButton
                accessibilityLabel={t('menu', { name: list.name })}
                icon="dots-vertical"
                onPress={() => setIsMenuOpen(true)}
              />
            }
            onDismiss={() => setIsMenuOpen(false)}
            visible={isMenuOpen}
          >
            <Menu.Item
              leadingIcon="pencil"
              onPress={() => {
                setIsMenuOpen(false);
                mutation.reset();
                setIsRenaming(true);
              }}
              title={t('rename')}
            />
            {list.items.length > 0 ? (
              <Menu.Item
                leadingIcon="content-save"
                onPress={() => {
                  setIsMenuOpen(false);
                  saveListAsPresetMutation.reset();
                  setSaveAsPresetErrorMessage(undefined);
                  setIsSavingAsPreset(true);
                }}
                title={tPreset('saveListAsPreset')}
              />
            ) : null}
            <Menu.Item
              leadingIcon="sort"
              onPress={() => {
                setIsMenuOpen(false);
                router.push({
                  pathname: '/shopping/[listId]/order',
                  params: { listId: list.id },
                });
              }}
              title={t('changeStoreOrder')}
            />
            <Menu.Item
              leadingIcon="gesture-swipe-vertical"
              onPress={() => {
                setIsMenuOpen(false);
                router.push({
                  pathname: '/shopping/[listId]/manual-order',
                  params: { listId: list.id },
                });
              }}
              title={t('changeManualOrder')}
            />
            <Menu.Item
              leadingIcon="delete"
              onPress={() => {
                setIsMenuOpen(false);
                deleteList(list);
                leaveList();
              }}
              title={t('deleteList')}
            />
          </Menu>
        ) : null}
      </View>
      {listQuery.isLoading ? <PageLoader accessibilityLabel={t('listLoading')} /> : null}
      {showLoadFailure ? (
        <View style={styles.section}>
          <Text accessibilityRole="alert" style={{ color: theme.colors.error }}>
            {isMissing ? t('listNotFound') : t('listLoadError')}
          </Text>
          {isListIdValid ? (
            <Button
              isLoading={listQuery.isFetching}
              label={t('retry')}
              onPress={() => {
                void listQuery.refetch();
              }}
              variant="secondary"
            />
          ) : null}
        </View>
      ) : null}
      {list ? (
        <ShoppingProductListSection
          fixedListId={listId}
          interactionMode={interactionMode}
          layout="detail"
          onInteractionModeChange={setInteractionMode}
        />
      ) : null}
      {isSavingAsPreset && list ? (
        <ShoppingPresetNameDialog
          {...(saveAsPresetDialogErrorMessage !== undefined
            ? { errorMessage: saveAsPresetDialogErrorMessage }
            : {})}
          hasError={saveListAsPresetMutation.isError || saveAsPresetErrorMessage !== undefined}
          isSaving={saveListAsPresetMutation.isPending}
          mode={{ kind: 'saveFromList' }}
          onClose={() => {
            if (!saveListAsPresetMutation.isPending) {
              setIsSavingAsPreset(false);
              setSaveAsPresetErrorMessage(undefined);
            }
          }}
          onSubmit={(command: ShoppingPresetCommand) => {
            if (command.kind !== 'saveFromList') {
              return;
            }

            if (list.items.length > SHOPPING_PRESET_ENTRY_LIMIT) {
              setSaveAsPresetErrorMessage(tPreset('errors.listTooLargeForPreset'));
              return;
            }

            void saveListAsPresetMutation
              .mutateAsync({ listId: list.id, name: command.name })
              .then((preset) => {
                setIsSavingAsPreset(false);
                setSaveAsPresetErrorMessage(undefined);
                router.push({
                  pathname: '/shopping/presets/[presetId]',
                  params: { presetId: preset.id },
                });
              })
              .catch(() => undefined);
          }}
        />
      ) : null}
      {isRenaming && list ? (
        <ShoppingListNameDialog
          hasError={mutation.isError}
          isSaving={mutation.isPending}
          mode={{ kind: 'rename', listId: list.id, name: list.name }}
          onClose={() => {
            if (!mutation.isPending) {
              setIsRenaming(false);
            }
          }}
          onSubmit={(command) => {
            void runCommand(command).then((savedList) => {
              if (savedList) {
                setIsRenaming(false);
              }
            });
          }}
        />
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  section: { gap: spacing.md },
  screenContent: { flex: 1 },
  title: { flex: 1 },
  topBar: { alignItems: 'center', flexDirection: 'row', marginHorizontal: -spacing.sm },
});
