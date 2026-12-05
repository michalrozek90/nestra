import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { orderShoppingListItemsByCategory } from './shopping-list-store-order';

const bakery = 'bakery';
const dairy = 'dairy';
const missing = 'missing';

describe('orderShoppingListItemsByCategory', () => {
  it('keeps insertion order inside a category and puts a missing category last', () => {
    const ordered = orderShoppingListItemsByCategory(
      [
        { id: 'milk', productId: 'milk', categoryId: dairy, position: 0 },
        { id: 'bread', productId: 'bread', categoryId: bakery, position: 1 },
        { id: 'eggs', productId: 'eggs', categoryId: dairy, position: 2 },
        { id: 'spice', productId: 'spice', categoryId: missing, position: 3 },
      ],
      [bakery, dairy],
    );

    assert.deepEqual(
      ordered.map((item) => item.id),
      ['bread', 'milk', 'eggs', 'spice'],
    );
  });

  it('places a recategorized product after the products already in its category', () => {
    const ordered = orderShoppingListItemsByCategory(
      [
        { id: 'milk', productId: 'milk', categoryId: dairy, position: 0 },
        { id: 'eggs', productId: 'eggs', categoryId: dairy, position: 1 },
        { id: 'bread', productId: 'bread', categoryId: dairy, position: 4 },
      ],
      [bakery, dairy],
    );

    assert.deepEqual(
      ordered.map((item) => item.id),
      ['milk', 'eggs', 'bread'],
    );
  });
});
