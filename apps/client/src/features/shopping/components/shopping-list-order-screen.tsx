import type { ShoppingCategory } from '@nestra/contracts';
import { useTranslation } from 'react-i18next';
import { FlatList, StyleSheet, View } from 'react-native';
import { Text } from 'react-native-paper';

import { Button } from '@/components/button';
import { EmptyState } from '@/components/empty-state';
import { Header } from '@/components/header';
import { Loader } from '@/components/loader';
import { Screen } from '@/components/screen';
import { SectionHeader } from '@/components/section-header';
import { SettingsRadioGroup } from '@/components/settings-radio-group';
import { getSelectedLanguage } from '@/i18n/i18n';
import { spacing, typography } from '@/theme/tokens';
import { useNestraTheme } from '@/theme/themes';

import { useShoppingListOrder } from '../api/use-shopping-list-order';

export function ShoppingListOrderScreen({ userId }: { readonly userId: string }) {
  const { t } = useTranslation('shopping');
  const theme = useNestraTheme();
  const { orderQuery, mutation } = useShoppingListOrder(userId);
  const snapshot = orderQuery.data;
  const list = snapshot?.list ?? null;
  const profiles = snapshot?.profiles.collection.profiles ?? [];
  const categories = snapshot?.profiles.categories ?? [];
  const effectiveProfileId =
    list?.storeProfileId ?? snapshot?.profiles.collection.lastSelectedProfileId ?? null;
  const selectedProfile = profiles.find((profile) => profile.id === effectiveProfileId) ?? null;

  function selectProfile(storeProfileId: string) {
    if (list === null || list.storeProfileId === storeProfileId || mutation.isPending) {
      return;
    }

    mutation.mutate({ listId: list.id, storeProfileId });
  }

  return (
    <Screen contentStyle={styles.screen} isScrollable={false}>
      <Header
        description={list === null ? t('orderDescription') : list.name}
        title={t('orderTitle')}
      />
      {orderQuery.isPending ? <Loader accessibilityLabel={t('orderLoading')} /> : null}
      {orderQuery.isError ? (
        <View style={styles.section}>
          <Text accessibilityRole="alert" style={{ color: theme.colors.error }}>
            {t('orderLoadError')}
          </Text>
          <Button
            isLoading={orderQuery.isFetching}
            label={t('orderRetry')}
            onPress={() => {
              void orderQuery.refetch();
            }}
            variant="secondary"
          />
        </View>
      ) : null}
      {orderQuery.isSuccess && list === null ? (
        <EmptyState description={t('orderEmptyDescription')} title={t('orderEmptyTitle')} />
      ) : null}
      {list ? (
        <View style={styles.listColumn}>
          <View style={styles.section}>
            <SectionHeader title={t('orderProfile')} />
            <Text style={{ color: theme.colors.onSurfaceVariant }}>
              {selectedProfile
                ? t('orderUsingProfile', { name: selectedProfile.name })
                : t('orderUsingDefault')}
            </Text>
            {profiles.length === 0 ? (
              <Text>{t('orderNoProfiles')}</Text>
            ) : (
              <SettingsRadioGroup
                accessibilityLabel={t('orderProfile')}
                isDisabled={mutation.isPending}
                onValueChange={selectProfile}
                options={profiles.map((profile) => ({
                  value: profile.id,
                  title: profile.name,
                  description:
                    profile.id === snapshot?.profiles.collection.lastSelectedProfileId
                      ? t('orderLastUsed')
                      : undefined,
                }))}
                selectedHint={t('orderSelectedProfile')}
                value={effectiveProfileId ?? ''}
              />
            )}
            {mutation.isError ? (
              <View style={styles.section}>
                <Text accessibilityRole="alert" style={{ color: theme.colors.error }}>
                  {t('orderSaveError')}
                </Text>
                <Button
                  isLoading={mutation.isPending}
                  label={t('orderRetry')}
                  onPress={() => {
                    mutation.mutate(mutation.variables);
                  }}
                  variant="secondary"
                />
              </View>
            ) : null}
          </View>
          {list.items.length === 0 ? (
            <EmptyState
              description={t('orderNoProductsDescription')}
              title={t('orderNoProductsTitle')}
            />
          ) : (
            <FlatList
              data={list.items}
              keyExtractor={(item) => item.id}
              renderItem={({ item }) => (
                <View style={[styles.row, { borderBottomColor: theme.colors.outlineVariant }]}>
                  <Text ellipsizeMode="tail" numberOfLines={1} style={styles.name}>
                    {item.name}
                  </Text>
                  <Text style={{ color: theme.colors.onSurfaceVariant }}>
                    {categoryLabel(categories, item.categoryId)}
                  </Text>
                  <Text style={{ color: theme.colors.onSurfaceVariant }}>{item.quantity}</Text>
                </View>
              )}
              style={styles.products}
            />
          )}
        </View>
      ) : null}
    </Screen>
  );
}

function categoryLabel(categories: readonly ShoppingCategory[], categoryId: string): string {
  const category = categories.find((candidate) => candidate.id === categoryId);
  const language = getSelectedLanguage();

  return category?.labels?.[language] ?? category?.name ?? '';
}

const styles = StyleSheet.create({
  listColumn: {
    flex: 1,
    gap: spacing.lg,
  },
  name: {
    ...typography.body,
    flex: 1,
    minWidth: 0,
  },
  products: {
    flex: 1,
  },
  row: {
    alignItems: 'center',
    borderBottomWidth: StyleSheet.hairlineWidth,
    flexDirection: 'row',
    gap: spacing.md,
    minHeight: 48,
    paddingVertical: spacing.sm,
  },
  screen: {
    flex: 1,
    gap: spacing.lg,
  },
  section: {
    gap: spacing.sm,
  },
});
