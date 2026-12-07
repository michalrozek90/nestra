import type { ShoppingListSortMode } from '@nestra/contracts';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';
import { IconButton, Text } from 'react-native-paper';

import { Button } from '@/components/button';
import { EmptyState } from '@/components/empty-state';
import { Header } from '@/components/header';
import { PageLoader } from '@/components/page-loader';
import { Screen } from '@/components/screen';
import { SettingsRadioGroup } from '@/components/settings-radio-group';
import { spacing } from '@/theme/tokens';
import { useNestraTheme } from '@/theme/themes';

import { isShoppingListMissing } from '../home/shopping-home-api';
import { useShoppingUndo } from '../undo/shopping-undo-provider';
import { manualOrderWithHiddenItems } from './manual-order';
import { ManualOrderList } from './manual-order-list';
import { useManualOrder } from './use-manual-order';

export function ManualOrderScreen({
  userId,
  listId,
}: {
  readonly userId: string;
  readonly listId: string;
}) {
  const { t } = useTranslation('shoppingOrder');
  const router = useRouter();
  const theme = useNestraTheme();
  const { pendingRemovals } = useShoppingUndo();
  const { orderQuery, mutation, isListIdValid } = useManualOrder(userId, listId);
  const list = orderQuery.data;
  const isMissing =
    !isListIdValid || (list === undefined && isShoppingListMissing(orderQuery.error));
  const showLoadFailure = list === undefined && (orderQuery.isError || !isListIdValid);
  const hiddenItemIds = new Set(
    pendingRemovals.flatMap((removal) =>
      removal.kind === 'list-item' && list !== undefined && removal.containerId === list.id
        ? [removal.id]
        : [],
    ),
  );
  const visibleItems = list?.items.filter((item) => !hiddenItemIds.has(item.id)) ?? [];
  const isManual = list?.sortMode === 'manual';
  const isBusy = mutation.isPending || !orderQuery.isSuccess;

  function leaveManualOrder() {
    if (router.canGoBack()) {
      router.back();
      return;
    }

    router.dismissTo({ pathname: '/shopping/[listId]', params: { listId } });
  }

  function selectMode(sortMode: ShoppingListSortMode) {
    if (list === undefined || list.sortMode === sortMode || mutation.isPending) {
      return;
    }

    mutation.mutate({ kind: 'sort-mode', listId: list.id, sortMode });
  }

  function reorder(visibleItemIds: readonly string[]) {
    if (list === undefined || !isManual || mutation.isPending) {
      return;
    }

    const itemIds = manualOrderWithHiddenItems(
      list.items.map((item) => item.id),
      visibleItemIds,
      hiddenItemIds,
    );

    if (new Set(itemIds).size !== list.items.length) {
      return;
    }

    mutation.mutate({ kind: 'order', listId: list.id, itemIds });
  }

  return (
    <Screen>
      <View style={styles.topBar}>
        <IconButton accessibilityLabel={t('back')} icon="arrow-left" onPress={leaveManualOrder} />
        <View style={styles.title}>
          <Header
            description={list === undefined ? t('description') : list.name}
            title={t('title')}
          />
        </View>
      </View>
      {orderQuery.isPending ? <PageLoader accessibilityLabel={t('loading')} /> : null}
      {showLoadFailure ? (
        <View style={styles.section}>
          <Text accessibilityRole="alert" style={{ color: theme.colors.error }}>
            {isMissing ? t('listNotFound') : t('loadError')}
          </Text>
          <Button
            isLoading={orderQuery.isFetching}
            label={t('retry')}
            onPress={() => {
              void orderQuery.refetch();
            }}
            variant="secondary"
          />
        </View>
      ) : null}
      {list ? (
        <View style={styles.section}>
          <SettingsRadioGroup
            accessibilityLabel={t('mode')}
            isDisabled={isBusy}
            onValueChange={selectMode}
            options={[
              {
                value: 'store_profile',
                title: t('storeMode'),
                description: t('storeModeDescription'),
              },
              { value: 'manual', title: t('manualMode'), description: t('manualModeDescription') },
            ]}
            selectedHint={t('selectedMode')}
            value={list.sortMode}
          />
          {visibleItems.length === 0 ? (
            <EmptyState description={t('noProductsDescription')} title={t('noProductsTitle')} />
          ) : (
            <ManualOrderList
              isDisabled={isBusy || !isManual}
              items={visibleItems}
              onReorder={reorder}
            />
          )}
          {mutation.isError ? (
            <View style={styles.section}>
              <Text accessibilityRole="alert" style={{ color: theme.colors.error }}>
                {t('saveError')}
              </Text>
              <Button
                label={t('retry')}
                onPress={() => {
                  mutation.mutate(mutation.variables);
                }}
                variant="secondary"
              />
            </View>
          ) : null}
        </View>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  section: { gap: spacing.md },
  title: { flex: 1 },
  topBar: { alignItems: 'center', flexDirection: 'row', marginHorizontal: -spacing.sm },
});
