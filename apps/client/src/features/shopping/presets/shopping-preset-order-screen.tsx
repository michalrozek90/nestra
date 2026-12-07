import type { ShoppingCategory } from '@nestra/contracts';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { FlatList, StyleSheet, View } from 'react-native';
import { IconButton, Text } from 'react-native-paper';

import { Button } from '@/components/button';
import { EmptyState } from '@/components/empty-state';
import { Header } from '@/components/header';
import { PageLoader } from '@/components/page-loader';
import { Screen } from '@/components/screen';
import { SectionHeader } from '@/components/section-header';
import { SettingsRadioGroup } from '@/components/settings-radio-group';
import { getSelectedLanguage } from '@/i18n/i18n';
import { spacing, typography } from '@/theme/tokens';
import { useNestraTheme } from '@/theme/themes';

import { displayOrderedPresetEntriesFromSnapshot } from './order-preset-entries';
import { isShoppingPresetMissing } from './preset-api';
import {
  isShoppingPresetId,
  useShoppingPresetCatalogQuery,
  useUpdateShoppingPresetMutation,
} from './use-shopping-preset-queries';

const implicitProfileValue = '__implicit__';

export function ShoppingPresetOrderScreen({
  userId,
  presetId,
}: {
  readonly userId: string;
  readonly presetId: string;
}) {
  const { t } = useTranslation('shoppingPreset');
  const router = useRouter();
  const theme = useNestraTheme();
  const catalogQuery = useShoppingPresetCatalogQuery(userId, presetId);
  const updateMutation = useUpdateShoppingPresetMutation(userId);
  const isPresetIdValid = isShoppingPresetId(presetId);
  const snapshot = catalogQuery.data;
  const preset = snapshot?.preset;
  const isMissing =
    !isPresetIdValid || (preset === undefined && isShoppingPresetMissing(catalogQuery.error));
  const showLoadFailure = preset === undefined && (catalogQuery.isError || !isPresetIdValid);
  const profiles = snapshot?.profiles.collection.profiles ?? [];
  const categories = snapshot?.profiles.categories ?? [];
  const radioValue = preset?.storeProfileId ?? implicitProfileValue;
  const displayEntries =
    snapshot && preset
      ? displayOrderedPresetEntriesFromSnapshot(
          preset,
          snapshot.profiles.collection,
          snapshot.profiles.categories,
        )
      : [];

  function leaveOrder() {
    if (router.canGoBack()) {
      router.back();
      return;
    }

    router.dismissTo({
      pathname: '/shopping/presets/[presetId]',
      params: { presetId },
    });
  }

  function selectProfile(value: string) {
    if (preset === undefined || updateMutation.isPending) {
      return;
    }

    if (value === implicitProfileValue) {
      if (preset.storeProfileId === null) {
        return;
      }

      updateMutation.mutate({ presetId: preset.id, patch: { storeProfileId: null } });
      return;
    }

    if (preset.storeProfileId === value) {
      return;
    }

    updateMutation.mutate({ presetId: preset.id, patch: { storeProfileId: value } });
  }

  return (
    <Screen contentStyle={styles.screen} isScrollable={false}>
      <View style={styles.topBar}>
        <IconButton accessibilityLabel={t('orderBack')} icon="arrow-left" onPress={leaveOrder} />
        <View style={styles.title}>
          <Header
            description={preset === undefined ? t('orderDescription') : preset.name}
            title={t('orderTitle')}
          />
        </View>
      </View>
      {catalogQuery.isPending ? <PageLoader accessibilityLabel={t('orderLoading')} /> : null}
      {showLoadFailure ? (
        <View style={styles.section}>
          <Text accessibilityRole="alert" style={{ color: theme.colors.error }}>
            {isMissing ? t('notFound') : t('loadError')}
          </Text>
          {isPresetIdValid ? (
            <Button
              isLoading={catalogQuery.isFetching}
              label={t('orderRetry')}
              onPress={() => {
                void catalogQuery.refetch();
              }}
              variant="secondary"
            />
          ) : null}
        </View>
      ) : null}
      {preset ? (
        <View style={styles.listColumn}>
          <View style={styles.section}>
            <SectionHeader title={t('orderProfile')} />
            <Text style={{ color: theme.colors.onSurfaceVariant }}>
              {preset.storeProfileId !== null
                ? t('orderExplicitProfile')
                : t('orderImplicitProfile')}
            </Text>
            <SettingsRadioGroup
              accessibilityLabel={t('orderProfile')}
              isDisabled={updateMutation.isPending}
              onValueChange={selectProfile}
              options={[
                {
                  value: implicitProfileValue,
                  title: t('orderClearProfile'),
                  description: t('orderUsingDefault'),
                },
                ...profiles.map((profile) => ({
                  value: profile.id,
                  title: profile.name,
                  description:
                    profile.id === snapshot?.profiles.collection.lastSelectedProfileId
                      ? t('orderLastUsed')
                      : undefined,
                })),
              ]}
              selectedHint={t('orderSelectedProfile')}
              value={radioValue}
            />
            {profiles.length === 0 ? <Text>{t('orderNoProfiles')}</Text> : null}
            {updateMutation.isError ? (
              <Text accessibilityRole="alert" style={{ color: theme.colors.error }}>
                {t('orderSaveError')}
              </Text>
            ) : null}
          </View>
          {displayEntries.length === 0 ? (
            <EmptyState description={t('emptyDescription')} title={t('emptyTitle')} />
          ) : (
            <FlatList
              data={displayEntries}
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
  title: {
    flex: 1,
  },
  topBar: {
    alignItems: 'center',
    flexDirection: 'row',
    marginHorizontal: -spacing.sm,
  },
});
