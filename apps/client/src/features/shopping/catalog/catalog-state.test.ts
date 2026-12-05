import {
  SHOPPING_OTHER_CATEGORY_ID,
  type ShoppingCategory,
  type ShoppingProduct,
} from '@nestra/contracts';
import { describe, expect, it } from 'vitest';

import { applyCatalogChange } from './catalog-state';

const timestamp = '2026-08-27T00:00:00.000Z';

function category(id: string, name: string): ShoppingCategory {
  return {
    id,
    kind: 'custom',
    builtInKey: null,
    name,
    labels: null,
    createdAt: timestamp,
    updatedAt: timestamp,
  };
}

function product(id: string, categoryId: string): ShoppingProduct {
  return {
    id,
    name: 'Milk',
    categoryId,
    usageCount: 1,
    lastUsedAt: timestamp,
    archivedAt: null,
    createdAt: timestamp,
    updatedAt: timestamp,
  };
}

describe('applyCatalogChange', () => {
  it('moves products to Other when a custom category is deleted', () => {
    const customId = '11111111-1111-4111-8111-111111111111';
    const next = applyCatalogChange(
      {
        categories: [category(customId, 'Snacks'), category(SHOPPING_OTHER_CATEGORY_ID, 'Other')],
        products: [product('22222222-2222-4222-8222-222222222222', customId)],
      },
      { kind: 'category-deleted', categoryId: customId },
    );

    expect(next.categories.map((item) => item.id)).toEqual([SHOPPING_OTHER_CATEGORY_ID]);
    expect(next.products[0]?.categoryId).toBe(SHOPPING_OTHER_CATEGORY_ID);
    expect(next.products[0]?.id).toBe('22222222-2222-4222-8222-222222222222');
  });

  it('drops an archived product from suggestions and keeps the rest', () => {
    const kept = product('33333333-3333-4333-8333-333333333333', SHOPPING_OTHER_CATEGORY_ID);
    const removed = product('44444444-4444-4444-8444-444444444444', SHOPPING_OTHER_CATEGORY_ID);
    const next = applyCatalogChange(
      { categories: [], products: [kept, removed] },
      { kind: 'product-archived', productId: removed.id },
    );

    expect(next.products).toEqual([kept]);
  });
});
