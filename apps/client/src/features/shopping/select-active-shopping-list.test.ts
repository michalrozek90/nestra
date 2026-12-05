import type { ShoppingListSummary } from '@nestra/contracts';
import { describe, expect, it } from 'vitest';

import { selectActiveShoppingList } from './select-active-shopping-list';

function shoppingList(
  list: Pick<ShoppingListSummary, 'id' | 'updatedAt'> & Partial<ShoppingListSummary>,
): ShoppingListSummary {
  return {
    name: 'List',
    storeProfileId: null,
    sortMode: 'store_profile',
    itemCount: 0,
    createdAt: list.updatedAt,
    ...list,
  };
}

describe('selectActiveShoppingList', () => {
  it('chooses the most recently updated list and breaks ties by id', () => {
    const olderList = shoppingList({
      id: 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
      updatedAt: '2026-12-01T00:00:00.000Z',
    });
    const newerList = shoppingList({
      id: 'cccccccc-cccc-4ccc-8ccc-cccccccccccc',
      updatedAt: '2026-12-05T00:00:00.000Z',
    });
    const sameTimeEarlierId = shoppingList({
      id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
      updatedAt: '2026-12-05T00:00:00.000Z',
    });

    expect(selectActiveShoppingList([olderList, newerList, sameTimeEarlierId])?.id).toBe(
      sameTimeEarlierId.id,
    );
    expect(selectActiveShoppingList([])).toBeNull();
  });
});
