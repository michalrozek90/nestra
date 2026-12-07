import { useRouter } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';
import { IconButton, Menu, Text } from 'react-native-paper';

import { Button } from '@/components/button';
import { Header } from '@/components/header';
import { PageLoader } from '@/components/page-loader';
import { Screen } from '@/components/screen';
import { SectionHeader } from '@/components/section-header';
import { spacing } from '@/theme/tokens';
import { useNestraTheme } from '@/theme/themes';

import {
  ShoppingListNameDialog,
  type ShoppingListDialogMode,
} from '../home/shopping-list-name-dialog';
import { useCreateShoppingListFromPreset } from '../home/use-shopping-home';
import { withoutPendingEntities } from './library-visibility';
import { useShoppingLibrary } from './use-shopping-library';

export function ShoppingLibraryScreen({ userId }: { readonly userId: string }) {
  const { t } = useTranslation('shoppingLibrary');
  const router = useRouter();
  const theme = useNestraTheme();
  const { libraryQuery, pendingRemovals, deleteList, deletePreset } = useShoppingLibrary(userId);
  const createListFromPresetMutation = useCreateShoppingListFromPreset(userId);
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);
  const [listDialog, setListDialog] = useState<Extract<
    ShoppingListDialogMode,
    { kind: 'createFromPreset' }
  > | null>(null);
  const lists = withoutPendingEntities(libraryQuery.data?.lists ?? [], pendingRemovals, 'list');
  const presets = withoutPendingEntities(
    libraryQuery.data?.presets ?? [],
    pendingRemovals,
    'preset',
  );

  return (
    <Screen>
      <View style={styles.topBar}>
        <IconButton
          accessibilityLabel={t('back')}
          icon="arrow-left"
          onPress={() => router.dismissTo('/shopping')}
        />
        <View style={styles.title}>
          <Header description={t('description')} title={t('title')} />
        </View>
      </View>
      {libraryQuery.isPending ? <PageLoader accessibilityLabel={t('loading')} /> : null}
      {libraryQuery.isError ? (
        <View style={styles.section}>
          <Text accessibilityRole="alert" style={{ color: theme.colors.error }}>
            {t('loadError')}
          </Text>
          <Button
            isLoading={libraryQuery.isFetching}
            label={t('retry')}
            onPress={() => {
              void libraryQuery.refetch();
            }}
            variant="secondary"
          />
        </View>
      ) : null}
      {libraryQuery.data ? (
        <View style={styles.section}>
          <SectionHeader title={t('lists')} />
          {lists.length === 0 ? <Text>{t('emptyLists')}</Text> : null}
          {lists.map((list) => (
            <View key={list.id} style={styles.row}>
              <Text ellipsizeMode="tail" numberOfLines={1} style={styles.name}>
                {list.name}
              </Text>
              <Menu
                anchor={
                  <IconButton
                    accessibilityLabel={t('menu', { name: list.name })}
                    icon="dots-vertical"
                    onPress={() => setOpenMenuId(`list:${list.id}`)}
                  />
                }
                onDismiss={() => setOpenMenuId(null)}
                visible={openMenuId === `list:${list.id}`}
              >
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
          ))}
          <SectionHeader title={t('presets')} />
          {presets.length === 0 ? <Text>{t('emptyPresets')}</Text> : null}
          {presets.map((preset) => (
            <View key={preset.id} style={styles.row}>
              <Text ellipsizeMode="tail" numberOfLines={1} style={styles.name}>
                {preset.name}
              </Text>
              <Menu
                anchor={
                  <IconButton
                    accessibilityLabel={t('menu', { name: preset.name })}
                    icon="dots-vertical"
                    onPress={() => setOpenMenuId(`preset:${preset.id}`)}
                  />
                }
                onDismiss={() => setOpenMenuId(null)}
                visible={openMenuId === `preset:${preset.id}`}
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
                  leadingIcon="delete"
                  onPress={() => {
                    setOpenMenuId(null);
                    deletePreset(preset);
                  }}
                  title={t('deletePreset')}
                />
              </Menu>
            </View>
          ))}
        </View>
      ) : null}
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
    </Screen>
  );
}

const styles = StyleSheet.create({
  name: { flex: 1 },
  row: { alignItems: 'center', flexDirection: 'row', gap: spacing.sm, minHeight: 48 },
  section: { gap: spacing.md },
  title: { flex: 1 },
  topBar: { alignItems: 'center', flexDirection: 'row', marginHorizontal: -spacing.sm },
});
