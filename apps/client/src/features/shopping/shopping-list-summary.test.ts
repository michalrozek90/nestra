import type { ShoppingList } from '@nestra/contracts';
import { describe, expect, it } from 'vitest';

import { rememberShoppingListSummary } from './shopping-list-summary';

function shoppingList(name: string): ShoppingList {
  return {
    id: '11111111-1111-4111-8111-111111111111',
    name,
    storeProfileId: null,
    sortMode: 'store_profile',
    items: [],
    createdAt: '2026-12-01T00:00:00.000Z',
    updatedAt: '2026-12-02T00:00:00.000Z',
  };
}

describe('rememberShoppingListSummary', () => {
  it('updates a renamed list in place and appends a new one', () => {
    const existing = {
      id: '22222222-2222-4222-8222-222222222222',
      name: 'Other',
      storeProfileId: null,
      sortMode: 'manual' as const,
      itemCount: 2,
      createdAt: '2026-11-01T00:00:00.000Z',
      updatedAt: '2026-11-02T00:00:00.000Z',
    };
    const renamed = rememberShoppingListSummary(
      [existing, ...rememberShoppingListSummary(undefined, shoppingList('Groceries'))],
      shoppingList('Weekend'),
    );

    expect(renamed.map((list) => list.name)).toEqual(['Other', 'Weekend']);
    expect(
      rememberShoppingListSummary([existing], shoppingList('New')).map((list) => list.id),
    ).toEqual([existing.id, '11111111-1111-4111-8111-111111111111']);
  });
});
