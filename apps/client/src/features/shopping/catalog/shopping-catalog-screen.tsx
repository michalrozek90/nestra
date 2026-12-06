import { SHOPPING_OTHER_CATEGORY_ID, type ShoppingCategory } from '@nestra/contracts';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import { IconButton, Text } from 'react-native-paper';

import { Button } from '@/components/button';
import { Header } from '@/components/header';
import { Loader } from '@/components/loader';
import { Screen } from '@/components/screen';
import { SectionHeader } from '@/components/section-header';
import { getSelectedLanguage } from '@/i18n/i18n';
import { getResponsiveLayout } from '@/theme/breakpoints';
import { spacing } from '@/theme/tokens';
import { useNestraTheme } from '@/theme/themes';

import { CatalogDialog, type CatalogDialogMode } from './catalog-dialog';
import type { CatalogCommand } from './catalog-api';
import { catalogSaveErrorKey } from './catalog-save-error';
import { useShoppingCatalog } from './use-shopping-catalog';

export function ShoppingCatalogScreen({ userId }: { readonly userId: string }) {
  const { t } = useTranslation('settings');
  const router = useRouter();
  const theme = useNestraTheme();
  const { width } = useWindowDimensions();
  const isCompact = getResponsiveLayout(width) === 'compact';
  const { catalogQuery, mutation, runCommand } = useShoppingCatalog(userId);
  const [dialog, setDialog] = useState<CatalogDialogMode | null>(null);
  const snapshot = catalogQuery.data;
  const categories = snapshot?.categories ?? [];
  const products = snapshot?.products ?? [];
  const defaultCategoryId =
    categories.find((category) => category.id === SHOPPING_OTHER_CATEGORY_ID)?.id ??
    categories[0]?.id;
  const isBusy = mutation.isPending || !catalogQuery.isSuccess;

  function openDialog(mode: CatalogDialogMode) {
    mutation.reset();
    setDialog(mode);
  }

  async function submitDialog(command: CatalogCommand) {
    const change = await runCommand(command);
    if (change) {
      setDialog(null);
    }
  }

  function leaveCatalog() {
    if (router.canGoBack()) {
      router.back();
      return;
    }

    router.dismissTo('/shopping/settings');
  }

  return (
    <Screen>
      <View style={styles.topBar}>
        <IconButton
          accessibilityLabel={t('shoppingCatalog.back')}
          icon="arrow-left"
          onPress={leaveCatalog}
        />
        <View style={styles.title}>
          <Header title={t('shoppingCatalog.title')} />
        </View>
      </View>
      {catalogQuery.isPending ? <Loader accessibilityLabel={t('shoppingCatalog.loading')} /> : null}
      {catalogQuery.isError ? (
        <View style={styles.section}>
          <Text accessibilityRole="alert" style={{ color: theme.colors.error }}>
            {t('shoppingCatalog.loadError')}
          </Text>
          <Button
            isLoading={catalogQuery.isFetching}
            label={t('shoppingCatalog.retry')}
            onPress={() => {
              void catalogQuery.refetch();
            }}
            variant="secondary"
          />
        </View>
      ) : null}
      {snapshot ? (
        <View style={[styles.columns, !isCompact && styles.desktopColumns]}>
          <View style={[styles.section, !isCompact && styles.column]}>
            <SectionHeader title={t('shoppingCatalog.categories')} />
            <Button
              isDisabled={isBusy}
              label={t('shoppingCatalog.createCategory')}
              onPress={() => openDialog({ kind: 'create-category' })}
            />
            {categories.map((category) => (
              <View key={category.id} style={styles.row}>
                <Text>{categoryTitle(category)}</Text>
                {category.kind === 'built_in' ? (
                  <Text style={{ color: theme.colors.onSurfaceVariant }}>
                    {category.id === SHOPPING_OTHER_CATEGORY_ID
                      ? t('shoppingCatalog.otherDescription')
                      : t('shoppingCatalog.builtIn')}
                  </Text>
                ) : (
                  <View style={styles.actions}>
                    <Button
                      isDisabled={isBusy || category.name === null}
                      label={t('shoppingCatalog.renameCategory')}
                      onPress={() => {
                        if (category.name === null) {
                          return;
                        }

                        openDialog({
                          kind: 'rename-category',
                          categoryId: category.id,
                          name: category.name,
                        });
                      }}
                      variant="secondary"
                    />
                    <Button
                      isDisabled={isBusy}
                      label={t('shoppingCatalog.deleteCategory')}
                      onPress={() =>
                        openDialog({
                          kind: 'delete-category',
                          categoryId: category.id,
                          name: categoryTitle(category),
                        })
                      }
                      variant="destructive"
                    />
                  </View>
                )}
              </View>
            ))}
          </View>
          <View style={[styles.section, !isCompact && styles.column]}>
            <SectionHeader title={t('shoppingCatalog.products')} />
            <Button
              isDisabled={isBusy || defaultCategoryId === undefined}
              label={t('shoppingCatalog.createProduct')}
              onPress={() => {
                if (defaultCategoryId === undefined) {
                  return;
                }

                openDialog({ kind: 'create-product', categoryId: defaultCategoryId });
              }}
            />
            {products.length === 0 ? <Text>{t('shoppingCatalog.emptyProducts')}</Text> : null}
            {products.map((product) => (
              <View key={product.id} style={styles.row}>
                <Text>{product.name}</Text>
                <Text style={{ color: theme.colors.onSurfaceVariant }}>
                  {categoryTitle(categories.find((category) => category.id === product.categoryId))}
                </Text>
                <View style={styles.actions}>
                  <Button
                    isDisabled={isBusy}
                    label={t('shoppingCatalog.renameProduct')}
                    onPress={() =>
                      openDialog({
                        kind: 'rename-product',
                        productId: product.id,
                        name: product.name,
                      })
                    }
                    variant="secondary"
                  />
                  <Button
                    isDisabled={isBusy}
                    label={t('shoppingCatalog.changeCategory')}
                    onPress={() =>
                      openDialog({
                        kind: 'recategorize-product',
                        productId: product.id,
                        name: product.name,
                        categoryId: product.categoryId,
                      })
                    }
                    variant="secondary"
                  />
                  <Button
                    isDisabled={isBusy}
                    label={t('shoppingCatalog.removeProduct')}
                    onPress={() =>
                      openDialog({
                        kind: 'archive-product',
                        productId: product.id,
                        name: product.name,
                      })
                    }
                    variant="destructive"
                  />
                </View>
              </View>
            ))}
          </View>
        </View>
      ) : null}
      {dialog ? (
        <CatalogDialog
          categories={categories}
          errorMessage={
            mutation.isError ? t(`shoppingCatalog.${catalogSaveErrorKey(mutation.error)}`) : null
          }
          isSaving={mutation.isPending}
          mode={dialog}
          onClose={() => {
            mutation.reset();
            setDialog(null);
          }}
          onSubmit={(command) => {
            void submitDialog(command);
          }}
        />
      ) : null}
    </Screen>
  );
}

function categoryTitle(category: ShoppingCategory | undefined): string {
  if (category === undefined) {
    return '';
  }

  const language = getSelectedLanguage();

  return category.labels?.[language] ?? category.name ?? '';
}

const styles = StyleSheet.create({
  actions: {
    alignItems: 'flex-start',
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  column: {
    flex: 1,
    minWidth: 0,
  },
  columns: {
    gap: spacing.xl,
  },
  desktopColumns: {
    alignItems: 'flex-start',
    flexDirection: 'row',
  },
  row: {
    gap: spacing.sm,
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
