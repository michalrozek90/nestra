import { SHOPPING_PRESET_LIMIT } from '@nestra/contracts';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import { IconButton, Menu, SegmentedButtons, Text } from 'react-native-paper';

import { Button } from '@/components/button';
import { EmptyState } from '@/components/empty-state';
import { Header } from '@/components/header';
import { PageLoader } from '@/components/page-loader';
import { Screen } from '@/components/screen';
import { getResponsiveLayout } from '@/theme/breakpoints';
import { sizes, spacing } from '@/theme/tokens';
import { useNestraTheme } from '@/theme/themes';

import {
  ShoppingPresetNameDialog,
  type ShoppingPresetCommand,
  type ShoppingPresetDialogMode,
} from '../presets/shopping-preset-name-dialog';
import { useShoppingPresetHomeMutations } from '../presets/use-shopping-preset-queries';
import { useResolvedActiveShoppingList } from '../active-shopping-list';
import { useShoppingUndo } from '../undo/shopping-undo-provider';
import type { ShoppingHome } from './shopping-home-api';
import { ShoppingListNameDialog, type ShoppingListDialogMode } from './shopping-list-name-dialog';
import { useCreateShoppingListFromPreset } from './use-shopping-home';
import {
  resolveShoppingHomeView,
  visibleShoppingLists,
  visibleShoppingPresets,
} from './shopping-home-state';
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
  const { t: tLibrary } = useTranslation('shoppingLibrary');
  const router = useRouter();
  const theme = useNestraTheme();
  const { width } = useWindowDimensions();
  const isCompact = getResponsiveLayout(width) === 'compact';
  const params = useLocalSearchParams<{ view?: string | string[] }>();
  const selectedView = resolveShoppingHomeView(params.view);
  const { homeQuery, pendingRemovals, mutation, runCommand, deleteList } = useShoppingHome(userId);
  const { selectedList, selectList } = useResolvedActiveShoppingList();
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
      <Button
        isFullWidth={isCompact}
        label={tLibrary('open')}
        onPress={() => router.push('/shopping/library')}
        variant="secondary"
      />
      <SegmentedButtons
        buttons={[
          { value: 'lists', label: t('lists') },
          { value: 'presets', label: t('presets') },
        ]}
        onValueChange={selectView}
        value={selectedView}
      />
      {homeQuery.isPending ? <PageLoader accessibilityLabel={t('loading')} /> : null}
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
                  accessibilityLabel={
                    list.id === selectedList?.id
                      ? t('openActiveList', { name: list.name })
                      : t('openList', { name: list.name })
                  }
                  accessibilityRole="button"
                  onPress={() => {
                    selectList(list.id);
                    router.push({ pathname: '/shopping/[listId]', params: { listId: list.id } });
                  }}
                  style={styles.rowBody}
                >
                  <Text ellipsizeMode="tail" numberOfLines={1} style={styles.name}>
                    {list.name}
                  </Text>
                  <Text style={{ color: theme.colors.onSurfaceVariant }}>
                    {list.id === selectedList?.id
                      ? `${t('activeList')} · ${t('itemCount', { count: list.itemCount })}`
                      : t('itemCount', { count: list.itemCount })}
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
        <PresetSection home={homeQuery.data} userId={userId} />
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

              selectList(list.id);
              setDialog(null);
              if (command.kind === 'create' || command.kind === 'createFromPreset') {
                router.push({ pathname: '/shopping/[listId]', params: { listId: list.id } });
              }
            });
          }}
        />
      ) : null}
    </>
  );
}

function PresetSection({ home, userId }: { readonly home: ShoppingHome; readonly userId: string }) {
  const { t } = useTranslation('shoppingHome');
  const { t: tPreset } = useTranslation('shoppingPreset');
  const router = useRouter();
  const theme = useNestraTheme();
  const { width } = useWindowDimensions();
  const isCompact = getResponsiveLayout(width) === 'compact';
  const { pendingRemovals } = useShoppingUndo();
  const { selectList } = useResolvedActiveShoppingList();
  const { savePresetMutation, renamePresetMutation, deletePreset } =
    useShoppingPresetHomeMutations(userId);
  const createListFromPresetMutation = useCreateShoppingListFromPreset(userId);
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);
  const [dialog, setDialog] = useState<ShoppingPresetDialogMode | null>(null);
  const [listDialog, setListDialog] = useState<Extract<
    ShoppingListDialogMode,
    { kind: 'createFromPreset' }
  > | null>(null);
  const presets = visibleShoppingPresets(home.presets, pendingRemovals);
  const atPresetLimit = home.presets.length >= SHOPPING_PRESET_LIMIT;
  const presetMutation = dialog?.kind === 'rename' ? renamePresetMutation : savePresetMutation;

  async function runPresetCommand(command: ShoppingPresetCommand) {
    try {
      if (command.kind === 'create') {
        return await savePresetMutation.mutateAsync({ name: command.name });
      }

      if (command.kind === 'rename') {
        return await renamePresetMutation.mutateAsync({
          presetId: command.presetId,
          name: command.name,
        });
      }

      return null;
    } catch {
      return null;
    }
  }

  return (
    <>
      <View style={styles.section}>
        <Button
          isDisabled={atPresetLimit}
          isFullWidth={isCompact}
          label={tPreset('create')}
          onPress={() => {
            savePresetMutation.reset();
            setDialog({ kind: 'create' });
          }}
        />
        {atPresetLimit ? (
          <Text style={{ color: theme.colors.onSurfaceVariant }}>
            {tPreset('presetLimitReached')}
          </Text>
        ) : null}
        {presets.length === 0 ? (
          <EmptyState description={t('emptyPresetsDescription')} title={t('emptyPresetsTitle')} />
        ) : (
          presets.map((preset) => (
            <View key={preset.id} style={styles.row}>
              <Pressable
                accessibilityLabel={tPreset('openPreset', { name: preset.name })}
                accessibilityRole="button"
                onPress={() =>
                  router.push({
                    pathname: '/shopping/presets/[presetId]',
                    params: { presetId: preset.id },
                  })
                }
                style={styles.rowBody}
              >
                <Text ellipsizeMode="tail" numberOfLines={1} style={styles.name}>
                  {preset.name}
                </Text>
                <Text style={{ color: theme.colors.onSurfaceVariant }}>
                  {t('entryCount', { count: preset.entryCount })}
                </Text>
              </Pressable>
              <Menu
                anchor={
                  <IconButton
                    accessibilityLabel={t('menu', { name: preset.name })}
                    icon="dots-vertical"
                    onPress={() => setOpenMenuId(preset.id)}
                  />
                }
                onDismiss={() => setOpenMenuId(null)}
                visible={openMenuId === preset.id}
              >
                <Menu.Item
                  leadingIcon="playlist-plus"
                  onPress={() => {
                    setOpenMenuId(null);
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
                  leadingIcon="pencil"
                  onPress={() => {
                    setOpenMenuId(null);
                    renamePresetMutation.reset();
                    setDialog({ kind: 'rename', presetId: preset.id, name: preset.name });
                  }}
                  title={t('rename')}
                />
                <Menu.Item
                  leadingIcon="delete"
                  onPress={() => {
                    setOpenMenuId(null);
                    deletePreset(preset);
                  }}
                  title={tPreset('deletePreset')}
                />
              </Menu>
            </View>
          ))
        )}
      </View>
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
                selectList(list.id);
                setListDialog(null);
                router.push({ pathname: '/shopping/[listId]', params: { listId: list.id } });
              })
              .catch(() => undefined);
          }}
        />
      ) : null}
      {dialog ? (
        <ShoppingPresetNameDialog
          hasError={presetMutation.isError}
          isSaving={presetMutation.isPending}
          key={dialog.kind === 'rename' ? dialog.presetId : 'create'}
          mode={dialog}
          onClose={() => {
            if (!presetMutation.isPending) {
              setDialog(null);
            }
          }}
          onSubmit={(command) => {
            void runPresetCommand(command).then((preset) => {
              if (preset === null) {
                return;
              }

              setDialog(null);
              if (command.kind === 'create') {
                router.push({
                  pathname: '/shopping/presets/[presetId]',
                  params: { presetId: preset.id },
                });
              }
            });
          }}
        />
      ) : null}
    </>
  );
}

const styles = StyleSheet.create({
  name: { flex: 1 },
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
