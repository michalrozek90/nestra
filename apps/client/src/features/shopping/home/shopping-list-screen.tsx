import { useRouter } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';
import { IconButton, Menu, Text } from 'react-native-paper';

import { Button } from '@/components/button';
import { EmptyState } from '@/components/empty-state';
import { Header } from '@/components/header';
import { Loader } from '@/components/loader';
import { Screen } from '@/components/screen';
import { spacing } from '@/theme/tokens';
import { useNestraTheme } from '@/theme/themes';

import { ShoppingProductListSection } from '../components/shopping-product-list-screen';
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
  const router = useRouter();
  const theme = useNestraTheme();
  const { listQuery, isListIdValid, mutation, runCommand, deleteList } = useShoppingList(
    userId,
    listId,
  );
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isRenaming, setIsRenaming] = useState(false);
  const list = listQuery.data;
  const isMissing =
    !isListIdValid || (list === undefined && isShoppingListMissing(listQuery.error));
  const showLoadFailure = !list && (listQuery.isError || !isListIdValid);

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
      {listQuery.isLoading ? <Loader accessibilityLabel={t('listLoading')} /> : null}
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
      {list && list.items.length === 0 ? (
        <EmptyState description={t('emptyListDescription')} title={t('emptyListTitle')} />
      ) : null}
      {list && list.items.length > 0 ? (
        <ShoppingProductListSection fixedListId={listId} layout="detail" />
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
