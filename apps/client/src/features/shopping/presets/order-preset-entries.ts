import {
  getShoppingBuiltInCategoryPosition,
  type ShoppingCategory,
  type ShoppingCategoryList,
  type ShoppingPreset,
  type ShoppingPresetEntry,
  type ShoppingStoreProfile,
  type ShoppingStoreProfileCollection,
} from '@nestra/contracts';

type PresetEntrySortKey = {
  readonly id: string;
  readonly productId: string;
  readonly categoryId: string;
  readonly position: number;
};

export function orderShoppingPresetEntriesByCategory<T extends PresetEntrySortKey>(
  items: readonly T[],
  categoryIdsInOrder: readonly string[],
): T[] {
  const rankByCategoryId = new Map(
    categoryIdsInOrder.map((categoryId, index) => [categoryId, index]),
  );
  const unknownRank = categoryIdsInOrder.length;

  return [...items].sort((left, right) => {
    const leftRank = rankByCategoryId.get(left.categoryId) ?? unknownRank;
    const rightRank = rankByCategoryId.get(right.categoryId) ?? unknownRank;

    if (leftRank !== rightRank) {
      return leftRank - rightRank;
    }

    if (left.position !== right.position) {
      return left.position - right.position;
    }

    return left.id.localeCompare(right.id);
  });
}

export function listDefaultShoppingCategoryIds(
  categories: ShoppingCategoryList,
): readonly string[] {
  return [...categories]
    .sort(compareShoppingCategoriesForDefaultOrder)
    .map((category) => category.id);
}

export function resolvePresetCategoryOrder(input: {
  readonly preset: Pick<ShoppingPreset, 'storeProfileId'>;
  readonly profiles: readonly ShoppingStoreProfile[];
  readonly lastSelectedProfileId: string | null;
  readonly categories: ShoppingCategoryList;
}): readonly string[] {
  const defaultCategoryIds = listDefaultShoppingCategoryIds(input.categories);
  const explicitProfileId = input.preset.storeProfileId;

  if (explicitProfileId !== null) {
    const profile = input.profiles.find((candidate) => candidate.id === explicitProfileId);

    if (profile !== undefined) {
      return appendMissingCategoryIds(profile.categoryIds, defaultCategoryIds);
    }
  }

  if (input.lastSelectedProfileId !== null) {
    const profile = input.profiles.find(
      (candidate) => candidate.id === input.lastSelectedProfileId,
    );

    if (profile !== undefined) {
      return appendMissingCategoryIds(profile.categoryIds, defaultCategoryIds);
    }
  }

  return defaultCategoryIds;
}

export function displayOrderedPresetEntries(
  entries: readonly ShoppingPresetEntry[],
  categoryIdsInOrder: readonly string[],
): readonly ShoppingPresetEntry[] {
  return orderShoppingPresetEntriesByCategory(entries, categoryIdsInOrder);
}

export function displayOrderedPresetEntriesFromSnapshot(
  preset: ShoppingPreset,
  collection: ShoppingStoreProfileCollection,
  categories: ShoppingCategoryList,
): readonly ShoppingPresetEntry[] {
  const categoryIds = resolvePresetCategoryOrder({
    preset,
    profiles: collection.profiles,
    lastSelectedProfileId: collection.lastSelectedProfileId,
    categories,
  });

  return displayOrderedPresetEntries(preset.entries, categoryIds);
}

function appendMissingCategoryIds(
  categoryIds: readonly string[],
  defaultCategoryIds: readonly string[],
): readonly string[] {
  const seen = new Set(categoryIds);

  return [...categoryIds, ...defaultCategoryIds.filter((categoryId) => !seen.has(categoryId))];
}

function compareShoppingCategoriesForDefaultOrder(
  left: ShoppingCategory,
  right: ShoppingCategory,
): number {
  if (left.kind === 'built_in' && right.kind === 'built_in') {
    const leftKey = left.builtInKey;
    const rightKey = right.builtInKey;

    if (leftKey !== null && rightKey !== null) {
      return (
        getShoppingBuiltInCategoryPosition(leftKey) - getShoppingBuiltInCategoryPosition(rightKey)
      );
    }
  }

  if (left.kind === 'built_in') {
    return -1;
  }

  if (right.kind === 'built_in') {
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
