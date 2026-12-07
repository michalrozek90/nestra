import {
  getShoppingBuiltInCategoryPosition,
  SHOPPING_OTHER_CATEGORY_ID,
  type ShoppingCategory,
} from './shopping-category.schema';

export function compareShoppingCategoriesForDisplay(
  left: ShoppingCategory,
  right: ShoppingCategory,
): number {
  const leftIsOther = left.id === SHOPPING_OTHER_CATEGORY_ID;
  const rightIsOther = right.id === SHOPPING_OTHER_CATEGORY_ID;

  if (leftIsOther && !rightIsOther) {
    return 1;
  }

  if (!leftIsOther && rightIsOther) {
    return -1;
  }

  if (left.kind === 'built_in' && right.kind === 'built_in') {
    const leftKey = left.builtInKey;
    const rightKey = right.builtInKey;

    if (leftKey !== null && rightKey !== null) {
      return (
        getShoppingBuiltInCategoryPosition(leftKey) - getShoppingBuiltInCategoryPosition(rightKey)
      );
    }
  }

  if (left.kind === 'built_in' && right.kind === 'custom') {
    return -1;
  }

  if (left.kind === 'custom' && right.kind === 'built_in') {
    return 1;
  }

  const leftName = left.name ?? '';
  const rightName = right.name ?? '';

  return (
    leftName.localeCompare(rightName) ||
    left.createdAt.localeCompare(right.createdAt) ||
    left.id.localeCompare(right.id)
  );
}

export function sortShoppingCategoriesForDisplay(
  categories: readonly ShoppingCategory[],
): ShoppingCategory[] {
  return [...categories].sort(compareShoppingCategoriesForDisplay);
}

export function sortShoppingCategoryIdsForDisplay(
  categories: readonly ShoppingCategory[],
): readonly string[] {
  return sortShoppingCategoriesForDisplay(categories).map((category) => category.id);
}

export function ensureShoppingOtherCategoryLast(
  categoryIds: readonly string[],
  otherCategoryId: string = SHOPPING_OTHER_CATEGORY_ID,
): readonly string[] {
  if (!categoryIds.includes(otherCategoryId)) {
    return categoryIds;
  }

  return [...categoryIds.filter((categoryId) => categoryId !== otherCategoryId), otherCategoryId];
}
