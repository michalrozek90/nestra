import type { ShoppingListItem, ShoppingListSummary } from '@nestra/contracts';
import { describe, expect, it } from 'vitest';

import type { ShoppingRemoval } from '../undo/shopping-undo-queue';
import {
  isShoppingListId,
  orderedShoppingListItems,
  parseShoppingListName,
  resolveShoppingHomeView,
  visibleShoppingListItems,
  visibleShoppingLists,
  visibleShoppingPresets,
} from './shopping-home-state';

const listId = '11111111-1111-4111-8111-111111111111';
const otherListId = '22222222-2222-4222-8222-222222222222';

function list(id: string, itemCount: number): ShoppingListSummary {
  return {
    id,
    name: id === listId ? 'Groceries' : 'Empty week',
    storeProfileId: null,
    sortMode: 'store_profile',
    itemCount,
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
  };
}

describe('shopping home state', () => {
  it('opens on lists unless navigation already selects presets', () => {
    expect(resolveShoppingHomeView(undefined)).toBe('lists');
    expect(resolveShoppingHomeView('lists')).toBe('lists');
    expect(resolveShoppingHomeView('presets')).toBe('presets');
    expect(resolveShoppingHomeView(['presets'])).toBe('presets');
    expect(resolveShoppingHomeView('library')).toBe('lists');
  });

  it('accepts a normalized list name of at most 40 characters', () => {
    expect(parseShoppingListName('  Weekly   shop  ')).toBe('Weekly shop');
    expect(parseShoppingListName('a'.repeat(40))).toBe('a'.repeat(40));
    expect(parseShoppingListName('a'.repeat(41))).toBeNull();
    expect(parseShoppingListName('   ')).toBeNull();
  });

  it('recognizes only a list id as a shopping list route', () => {
    expect(isShoppingListId(listId)).toBe(true);
    expect(isShoppingListId('order')).toBe(false);
  });

  it('hides only a pending whole-preset deletion from the preset list', () => {
    const presets = [
      {
        id: listId,
        name: 'Weekly',
        storeProfileId: null,
        entryCount: 2,
        createdAt: '2026-01-01T00:00:00.000Z',
        updatedAt: '2026-01-01T00:00:00.000Z',
      },
      {
        id: otherListId,
        name: 'Breakfast',
        storeProfileId: null,
        entryCount: 1,
        createdAt: '2026-01-01T00:00:00.000Z',
        updatedAt: '2026-01-01T00:00:00.000Z',
      },
    ];
    const pendingPreset: ShoppingRemoval = { kind: 'preset', id: listId, name: 'Weekly' };

    expect(visibleShoppingPresets(presets, []).map((entry) => entry.id)).toEqual([
      listId,
      otherListId,
    ]);
    expect(visibleShoppingPresets(presets, [pendingPreset]).map((entry) => entry.id)).toEqual([
      otherListId,
    ]);
  });

  it('keeps empty lists visible and hides only a pending whole-list deletion', () => {
    const lists = [list(listId, 2), list(otherListId, 0)];
    const pendingList: ShoppingRemoval = { kind: 'list', id: listId, name: 'Groceries' };
    const pendingPreset: ShoppingRemoval = { kind: 'preset', id: otherListId, name: 'Breakfast' };
    const pendingItem: ShoppingRemoval = {
      kind: 'list-item',
      containerId: otherListId,
      id: listId,
      name: 'Milk',
    };

    expect(visibleShoppingLists(lists, []).map((entry) => entry.id)).toEqual([listId, otherListId]);
    expect(visibleShoppingLists(lists, [pendingList]).map((entry) => entry.itemCount)).toEqual([0]);
    expect(
      visibleShoppingLists(lists, [pendingPreset, pendingItem]).map((entry) => entry.id),
    ).toEqual([listId, otherListId]);
  });

  it('shows list products in their saved order', () => {
    const milk = item('33333333-3333-4333-8333-333333333333', 'Milk', 1);
    const bread = item('44444444-4444-4444-8444-444444444444', 'Bread', 0);

    expect(orderedShoppingListItems([milk, bread]).map((entry) => entry.name)).toEqual([
      'Bread',
      'Milk',
    ]);
  });

  it('hides only pending products from the matching shopping list', () => {
    const milk = item('33333333-3333-4333-8333-333333333333', 'Milk', 0);
    const bread = item('44444444-4444-4444-8444-444444444444', 'Bread', 1);
    const pendingMilk: ShoppingRemoval = {
      kind: 'list-item',
      containerId: listId,
      id: milk.id,
      name: milk.name,
    };
    const pendingBreadFromAnotherList: ShoppingRemoval = {
      kind: 'list-item',
      containerId: otherListId,
      id: bread.id,
      name: bread.name,
    };

    expect(
      visibleShoppingListItems([milk, bread], listId, [pendingMilk, pendingBreadFromAnotherList]),
    ).toEqual([bread]);
  });
});

function item(id: string, name: string, position: number): ShoppingListItem {
  return {
    id,
    productId: id,
    name,
    categoryId: '55555555-5555-4555-8555-555555555555',
    quantity: 1,
    position,
  };
}
