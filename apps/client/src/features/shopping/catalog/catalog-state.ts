import { SHOPPING_OTHER_CATEGORY_ID } from '@nestra/contracts';

import type { CatalogChange, CatalogSnapshot } from './catalog-api';

export function applyCatalogChange(
  snapshot: CatalogSnapshot,
  change: CatalogChange,
): CatalogSnapshot {
  switch (change.kind) {
    case 'category-saved':
      return {
        ...snapshot,
        categories: snapshot.categories.some((category) => category.id === change.category.id)
          ? snapshot.categories.map((category) =>
              category.id === change.category.id ? change.category : category,
            )
          : [...snapshot.categories, change.category],
      };
    case 'category-deleted':
      return {
        categories: snapshot.categories.filter((category) => category.id !== change.categoryId),
        products: snapshot.products.map((product) =>
          product.categoryId === change.categoryId
            ? { ...product, categoryId: SHOPPING_OTHER_CATEGORY_ID }
            : product,
        ),
      };
    case 'product-saved':
      return {
        ...snapshot,
        products: snapshot.products.some((product) => product.id === change.product.id)
          ? snapshot.products.map((product) =>
              product.id === change.product.id ? change.product : product,
            )
          : [...snapshot.products, change.product],
      };
    case 'product-archived':
      return {
        ...snapshot,
        products: snapshot.products.filter((product) => product.id !== change.productId),
      };
  }
}
