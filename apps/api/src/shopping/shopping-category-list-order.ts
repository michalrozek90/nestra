import { sortShoppingCategoryIdsForDisplay } from '@nestra/contracts';

import type { ShoppingCategoryEntity } from './entities/shopping-category.entity';
import { mapShoppingCategoryEntity } from './shopping-category-entity-map';

export function sortShoppingCategoryEntitiesForDisplay(
  categories: readonly ShoppingCategoryEntity[],
): ShoppingCategoryEntity[] {
  const orderById = new Map(
    sortShoppingCategoryIdsForDisplay(categories.map(mapShoppingCategoryEntity)).map(
      (categoryId, index) => [categoryId, index],
    ),
  );

  return [...categories].sort(
    (left, right) => (orderById.get(left.id) ?? 0) - (orderById.get(right.id) ?? 0),
  );
}
