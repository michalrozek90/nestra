import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import { IconButton, Menu, SegmentedButtons, Text } from 'react-native-paper';

import { Button } from '@/components/button';
import { EmptyState } from '@/components/empty-state';
import { Header } from '@/components/header';
import { Loader } from '@/components/loader';
import { Screen } from '@/components/screen';
import { getResponsiveLayout } from '@/theme/breakpoints';
import { sizes, spacing } from '@/theme/tokens';
import { useNestraTheme } from '@/theme/themes';

import type { ShoppingHome } from './shopping-home-api';
import { ShoppingListNameDialog, type ShoppingListDialogMode } from './shopping-list-name-dialog';
import { resolveShoppingHomeView, visibleShoppingLists } from './shopping-home-state';
import { useShoppingHome } from './use-shopping-home';

export function ShoppingHomeScreen({ userId }: { readonly userId: string }) {
  return (
    <Screen>
      <ShoppingHomeSection userId={userId} />
    </Screen>
  );
}

export function ShoppingHomeSection({ userId }: { readonly userId: string }) {
  const { t } = useTranslation('shoppingHome');
  const router = useRouter();
  const theme = useNestraTheme();
  const { width } = useWindowDimensions();
  const isCompact = getResponsiveLayout(width) === 'compact';
  const params = useLocalSearchParams<{ view?: string | string[] }>();
  const selectedView = resolveShoppingHomeView(params.view);
  const { homeQuery, pendingRemovals, mutation, runCommand, deleteList } = useShoppingHome(userId);
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);
  const [dialog, setDialog] = useState<ShoppingListDialogMode | null>(null);
  const lists = visibleShoppingLists(homeQuery.data?.lists ?? [], pendingRemovals);
  const showHomeLoadFailure = homeQuery.isError && homeQuery.data === undefined;

  function selectView(view: string) {
    if (view === 'lists' || view === 'presets') {
      router.setParams({ view });
    }
  }

  return (
    <>
      <Header description={t('listsDescription')} title={t('listsTitle')} />
      <SegmentedButtons
        buttons={[
          { value: 'lists', label: t('lists') },
          { value: 'presets', label: t('presets') },
        ]}
        onValueChange={selectView}
        value={selectedView}
      />
      {homeQuery.isPending ? <Loader accessibilityLabel={t('loading')} /> : null}
      {showHomeLoadFailure ? (
        <View style={styles.section}>
          <Text accessibilityRole="alert" style={{ color: theme.colors.error }}>
            {t('loadError')}
          </Text>
          <Button
            isLoading={homeQuery.isFetching}
            label={t('retry')}
            onPress={() => {
              void homeQuery.refetch();
            }}
            variant="secondary"
          />
        </View>
      ) : null}
      {homeQuery.data && selectedView === 'lists' ? (
        <View style={styles.section}>
          <Button
            isFullWidth={isCompact}
            label={t('create')}
            onPress={() => {
              mutation.reset();
              setDialog({ kind: 'create' });
            }}
          />
          {lists.length === 0 ? (
            <EmptyState description={t('emptyListsDescription')} title={t('emptyListsTitle')} />
          ) : (
            lists.map((list) => (
              <View key={list.id} style={styles.row}>
                <Pressable
                  accessibilityLabel={t('openList', { name: list.name })}
                  accessibilityRole="button"
                  onPress={() =>
                    router.push({ pathname: '/shopping/[listId]', params: { listId: list.id } })
                  }
                  style={styles.rowBody}
                >
                  <Text ellipsizeMode="tail" numberOfLines={1} style={styles.name}>
                    {list.name}
                  </Text>
                  <Text style={{ color: theme.colors.onSurfaceVariant }}>
                    {t('itemCount', { count: list.itemCount })}
                  </Text>
                </Pressable>
                <Menu
                  anchor={
                    <IconButton
                      accessibilityLabel={t('menu', { name: list.name })}
                      icon="dots-vertical"
                      onPress={() => setOpenMenuId(list.id)}
                    />
                  }
                  onDismiss={() => setOpenMenuId(null)}
                  visible={openMenuId === list.id}
                >
                  <Menu.Item
                    leadingIcon="pencil"
                    onPress={() => {
                      setOpenMenuId(null);
                      mutation.reset();
                      setDialog({ kind: 'rename', listId: list.id, name: list.name });
                    }}
                    title={t('rename')}
                  />
                  <Menu.Item
                    leadingIcon="delete"
                    onPress={() => {
                      setOpenMenuId(null);
                      deleteList(list);
                    }}
                    title={t('deleteList')}
                  />
                </Menu>
              </View>
            ))
          )}
        </View>
      ) : null}
      {homeQuery.data && selectedView === 'presets' ? (
        <PresetSection home={homeQuery.data} />
      ) : null}
      {dialog ? (
        <ShoppingListNameDialog
          hasError={mutation.isError}
          isSaving={mutation.isPending}
          key={dialog.kind === 'rename' ? dialog.listId : 'create'}
          mode={dialog}
          onClose={() => {
            if (!mutation.isPending) {
              setDialog(null);
            }
          }}
          onSubmit={(command) => {
            void runCommand(command).then((list) => {
              if (!list) {
                return;
              }

              setDialog(null);
              if (command.kind === 'create') {
                router.push({ pathname: '/shopping/[listId]', params: { listId: list.id } });
              }
            });
          }}
        />
      ) : null}
    </>
  );
}

function PresetSection({ home }: { readonly home: ShoppingHome }) {
  const { t } = useTranslation('shoppingHome');
  const theme = useNestraTheme();

  if (home.presets.length === 0) {
    return <EmptyState description={t('emptyPresetsDescription')} title={t('emptyPresetsTitle')} />;
  }

  return (
    <View style={styles.section}>
      {home.presets.map((preset) => (
        <View key={preset.id} style={styles.presetRow}>
          <Text ellipsizeMode="tail" numberOfLines={1} style={styles.name}>
            {preset.name}
          </Text>
          <Text style={{ color: theme.colors.onSurfaceVariant }}>
            {t('entryCount', { count: preset.entryCount })}
          </Text>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  name: { flex: 1 },
  presetRow: { gap: spacing.xs, minHeight: sizes.minimumTouchTarget, justifyContent: 'center' },
  row: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: spacing.sm,
    minHeight: sizes.minimumTouchTarget,
  },
  rowBody: {
    flex: 1,
    gap: spacing.xs,
    justifyContent: 'center',
    minHeight: sizes.minimumTouchTarget,
  },
  section: { gap: spacing.md },
});
