import type { ShoppingCategory } from '@nestra/contracts';

type CategoryBounds = {
  readonly y: number;
  readonly height: number;
};

export function getOrderedCategories(
  categories: readonly ShoppingCategory[],
  categoryIds: readonly string[],
): { readonly categories: readonly ShoppingCategory[]; readonly isComplete: boolean } {
  const remaining = new Map(categories.map((category) => [category.id, category]));
  const ordered: ShoppingCategory[] = [];
  let isComplete = true;

  for (const id of categoryIds) {
    const category = remaining.get(id);
    if (!category) {
      isComplete = false;
      continue;
    }

    ordered.push(category);
    remaining.delete(id);
  }

  return {
    categories: [...ordered, ...remaining.values()],
    isComplete: isComplete && remaining.size === 0,
  };
}

export function moveStoreCategory(
  categoryIds: readonly string[],
  fromIndex: number,
  toIndex: number,
): readonly string[] {
  const movedId = categoryIds[fromIndex];
  if (
    movedId === undefined ||
    toIndex < 0 ||
    toIndex >= categoryIds.length ||
    fromIndex === toIndex
  ) {
    return categoryIds;
  }

  const nextOrder = [...categoryIds];
  nextOrder.splice(fromIndex, 1);
  nextOrder.splice(toIndex, 0, movedId);
  return nextOrder;
}

export function getCategoryDropIndex(
  categoryIds: readonly string[],
  bounds: ReadonlyMap<string, CategoryBounds>,
  fromIndex: number,
  centerY: number,
): number {
  const hoveredIndex = categoryIds.findIndex((id) => {
    const row = bounds.get(id);
    return row !== undefined && centerY < row.y + row.height / 2;
  });
  const crossedRows = hoveredIndex === -1 ? categoryIds.length : hoveredIndex;

  // The original row remains in layout as a placeholder while it is dragged.
  return Math.max(0, crossedRows > fromIndex ? crossedRows - 1 : crossedRows);
}
