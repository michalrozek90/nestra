import {
  SHOPPING_CATEGORY_NAME_MAX_LENGTH,
  SHOPPING_PRODUCT_NAME_MAX_LENGTH,
  shoppingCategoryNameSchema,
  shoppingProductNameSchema,
  type ShoppingCategory,
} from '@nestra/contracts';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView, useWindowDimensions } from 'react-native';
import { Text, TextInput } from 'react-native-paper';

import { ActionDialog } from '@/components/action-dialog';
import { Button } from '@/components/button';
import { SettingsRadioGroup } from '@/components/settings-radio-group';
import { getSelectedLanguage } from '@/i18n/i18n';
import { useNestraTheme } from '@/theme/themes';

import type { CatalogCommand } from './catalog-api';

export type CatalogDialogMode =
  | { readonly kind: 'create-category' }
  | { readonly kind: 'rename-category'; readonly categoryId: string; readonly name: string }
  | { readonly kind: 'delete-category'; readonly categoryId: string; readonly name: string }
  | { readonly kind: 'create-product'; readonly categoryId: string }
  | {
      readonly kind: 'rename-product';
      readonly productId: string;
      readonly name: string;
    }
  | {
      readonly kind: 'recategorize-product';
      readonly productId: string;
      readonly name: string;
      readonly categoryId: string;
    }
  | { readonly kind: 'archive-product'; readonly productId: string; readonly name: string };

type CatalogDialogProps = {
  readonly mode: CatalogDialogMode;
  readonly categories: readonly ShoppingCategory[];
  readonly isSaving: boolean;
  readonly errorMessage: string | null;
  readonly onClose: () => void;
  readonly onSubmit: (command: CatalogCommand) => void;
};

export function CatalogDialog({
  mode,
  categories,
  isSaving,
  errorMessage,
  onClose,
  onSubmit,
}: CatalogDialogProps) {
  const { t } = useTranslation('settings');
  const theme = useNestraTheme();
  const { height } = useWindowDimensions();
  const isProductName = mode.kind === 'create-product' || mode.kind === 'rename-product';
  const isCategoryName = mode.kind === 'create-category' || mode.kind === 'rename-category';
  const needsName = isProductName || isCategoryName;
  const needsCategory = mode.kind === 'create-product' || mode.kind === 'recategorize-product';
  const isDelete = mode.kind === 'delete-category';
  const isArchive = mode.kind === 'archive-product';
  const [name, setName] = useState(
    mode.kind === 'rename-category' || mode.kind === 'rename-product' ? mode.name : '',
  );
  const [categoryId, setCategoryId] = useState(needsCategory ? mode.categoryId : '');
  const parsedName = isProductName
    ? shoppingProductNameSchema.safeParse(name)
    : shoppingCategoryNameSchema.safeParse(name);
  const nameIsValid = !needsName || parsedName.success;
  const categoryIsValid = !needsCategory || categoryId.length > 0;
  const canSubmit = !isSaving && (isDelete || isArchive || (nameIsValid && categoryIsValid));

  function submit() {
    if (!canSubmit) {
      return;
    }

    if (mode.kind === 'delete-category') {
      onSubmit({ kind: 'delete-category', categoryId: mode.categoryId });
      return;
    }

    if (mode.kind === 'archive-product') {
      onSubmit({ kind: 'archive-product', productId: mode.productId });
      return;
    }

    if (!parsedName.success && mode.kind !== 'recategorize-product') {
      return;
    }

    if (mode.kind === 'create-category' && parsedName.success) {
      onSubmit({ kind: 'create-category', name: parsedName.data });
      return;
    }

    if (mode.kind === 'rename-category' && parsedName.success) {
      onSubmit({ kind: 'rename-category', categoryId: mode.categoryId, name: parsedName.data });
      return;
    }

    if (mode.kind === 'create-product' && parsedName.success) {
      onSubmit({ kind: 'create-product', name: parsedName.data, categoryId });
      return;
    }

    if (mode.kind === 'rename-product' && parsedName.success) {
      onSubmit({ kind: 'rename-product', productId: mode.productId, name: parsedName.data });
      return;
    }

    if (mode.kind === 'recategorize-product') {
      onSubmit({
        kind: 'recategorize-product',
        productId: mode.productId,
        categoryId,
      });
    }
  }

  const titleKey =
    mode.kind === 'create-category'
      ? 'createCategory'
      : mode.kind === 'rename-category'
        ? 'renameCategory'
        : mode.kind === 'delete-category'
          ? 'deleteCategory'
          : mode.kind === 'create-product'
            ? 'createProduct'
            : mode.kind === 'rename-product'
              ? 'renameProduct'
              : mode.kind === 'recategorize-product'
                ? 'changeCategory'
                : 'removeProduct';
  const description = isDelete
    ? t('shoppingCatalog.deleteCategoryDescription', { name: mode.name })
    : isArchive
      ? t('shoppingCatalog.removeProductDescription', { name: mode.name })
      : mode.kind === 'recategorize-product'
        ? t('shoppingCatalog.productCategory')
        : isProductName
          ? t('shoppingCatalog.productNameDescription')
          : t('shoppingCatalog.categoryNameDescription');

  return (
    <ActionDialog
      actionLayout="side-by-side"
      description={description}
      descriptionAccessory={
        <>
          {needsName ? (
            <TextInput
              accessibilityLabel={
                isProductName ? t('shoppingCatalog.productName') : t('shoppingCatalog.categoryName')
              }
              autoFocus
              disabled={isSaving}
              label={
                isProductName ? t('shoppingCatalog.productName') : t('shoppingCatalog.categoryName')
              }
              maxLength={
                isProductName ? SHOPPING_PRODUCT_NAME_MAX_LENGTH : SHOPPING_CATEGORY_NAME_MAX_LENGTH
              }
              mode="outlined"
              onChangeText={setName}
              onSubmitEditing={submit}
              returnKeyType="done"
              value={name}
            />
          ) : null}
          {needsCategory ? (
            <ScrollView style={{ maxHeight: Math.round(height * 0.4) }}>
              <SettingsRadioGroup
                accessibilityLabel={t('shoppingCatalog.productCategory')}
                isDisabled={isSaving}
                onValueChange={setCategoryId}
                options={categories.map((category) => ({
                  value: category.id,
                  title: categoryTitle(category),
                }))}
                selectedHint={t('shoppingCatalog.productCategory')}
                value={categoryId}
              />
            </ScrollView>
          ) : null}
          {errorMessage ? (
            <Text accessibilityRole="alert" style={{ color: theme.colors.error }}>
              {errorMessage}
            </Text>
          ) : null}
        </>
      }
      dismissable={!isSaving}
      onDismiss={onClose}
      title={t(`shoppingCatalog.${titleKey}`)}
      visible
    >
      <Button
        isCompact
        isDisabled={isSaving}
        label={t('shoppingCatalog.cancel')}
        onPress={onClose}
        variant="secondary"
      />
      <Button
        isCompact
        isDisabled={!canSubmit}
        isLoading={isSaving}
        label={
          isDelete
            ? t('shoppingCatalog.delete')
            : isArchive
              ? t('shoppingCatalog.remove')
              : t('shoppingCatalog.save')
        }
        onPress={submit}
        variant={isDelete || isArchive ? 'destructive' : 'primary'}
      />
    </ActionDialog>
  );
}

function categoryTitle(category: ShoppingCategory): string {
  const language = getSelectedLanguage();

  return category.labels?.[language] ?? category.name ?? '';
}
