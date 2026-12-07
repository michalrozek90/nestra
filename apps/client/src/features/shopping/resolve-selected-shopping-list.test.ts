import type { ShoppingListSummary } from '@nestra/contracts';
import { describe, expect, it } from 'vitest';

import { resolveSelectedShoppingList } from './resolve-selected-shopping-list';

function shoppingList(
  list: Pick<ShoppingListSummary, 'id' | 'updatedAt' | 'name'> & Partial<ShoppingListSummary>,
): ShoppingListSummary {
  return {
    storeProfileId: null,
    sortMode: 'store_profile',
    itemCount: 0,
    createdAt: list.updatedAt,
    ...list,
  };
}

const olderList = shoppingList({
  id: 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
  name: 'Older',
  updatedAt: '2026-12-01T00:00:00.000Z',
});
const newerList = shoppingList({
  id: 'cccccccc-cccc-4ccc-8ccc-cccccccccccc',
  name: 'Newer',
  updatedAt: '2026-12-05T00:00:00.000Z',
});

describe('resolveSelectedShoppingList', () => {
  it('keeps an explicit choice even when another list was updated later', () => {
    expect(resolveSelectedShoppingList([olderList, newerList], olderList.id)?.id).toBe(
      olderList.id,
    );
  });

  it('falls back to the latest list when the choice is missing', () => {
    expect(resolveSelectedShoppingList([olderList, newerList], null)?.id).toBe(newerList.id);
    expect(
      resolveSelectedShoppingList([olderList, newerList], 'dddddddd-dddd-4ddd-8ddd-dddddddddddd')
        ?.id,
    ).toBe(newerList.id);
    expect(resolveSelectedShoppingList([], olderList.id)).toBeNull();
  });
});
