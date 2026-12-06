import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { SHOPPING_BUILT_IN_CATEGORY_IDS } from '@nestra/contracts';

import { orderShoppingItemsByCategory } from './shopping-list-manual-order';

describe('orderShoppingItemsByCategory', () => {
  it('keeps the previous position inside a category and leaves an unknown category last', () => {
    const ordered = orderShoppingItemsByCategory(
      [
        { id: 'milk', categoryId: SHOPPING_BUILT_IN_CATEGORY_IDS.dairy, position: 0 },
        { id: 'bread', categoryId: SHOPPING_BUILT_IN_CATEGORY_IDS.bakery, position: 1 },
        { id: 'eggs', categoryId: SHOPPING_BUILT_IN_CATEGORY_IDS.dairy, position: 2 },
        { id: 'spice', categoryId: 'missing-category', position: 3 },
      ],
      [SHOPPING_BUILT_IN_CATEGORY_IDS.bakery, SHOPPING_BUILT_IN_CATEGORY_IDS.dairy],
    );

    assert.deepEqual(
      ordered.map((item) => item.id),
      ['bread', 'milk', 'eggs', 'spice'],
    );
  });
});
