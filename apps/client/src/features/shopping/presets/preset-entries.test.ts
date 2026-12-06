import { describe, expect, it } from 'vitest';

import type { ShoppingPresetEntry } from '@nestra/contracts';

import {
  presetEntriesAfterAdd,
  presetEntriesAfterProductChange,
  presetEntriesAfterRemove,
} from './preset-entries';

function entry(
  overrides: Partial<ShoppingPresetEntry> & Pick<ShoppingPresetEntry, 'id'>,
): ShoppingPresetEntry {
  return {
    productId: overrides.productId ?? overrides.id,
    name: overrides.name ?? 'Item',
    categoryId: '0e8a4d21-6c59-4b73-a047-5f1d9c3e8b62',
    quantity: overrides.quantity ?? 1,
    position: overrides.position ?? 0,
    ...overrides,
  };
}

describe('presetEntriesAfterAdd', () => {
  it('merges duplicate product quantities', () => {
    const entries = [entry({ id: 'a', productId: 'p1', quantity: 2, position: 0 })];

    expect(presetEntriesAfterAdd(entries, 'p1', 3)).toEqual([{ productId: 'p1', quantity: 5 }]);
  });

  it('appends a new product', () => {
    const entries = [entry({ id: 'a', productId: 'p1', position: 0 })];

    expect(presetEntriesAfterAdd(entries, 'p2', 1)).toEqual([
      { productId: 'p1', quantity: 1 },
      { productId: 'p2', quantity: 1 },
    ]);
  });
});

describe('presetEntriesAfterProductChange', () => {
  it('merges when the replacement product already exists', () => {
    const entries = [
      entry({ id: 'a', productId: 'p1', quantity: 2, position: 0 }),
      entry({ id: 'b', productId: 'p2', quantity: 3, position: 1 }),
    ];

    expect(presetEntriesAfterProductChange(entries, 'a', 'p2', 4)).toEqual([
      { productId: 'p2', quantity: 7 },
    ]);
  });
});

describe('presetEntriesAfterRemove', () => {
  it('drops the removed entry', () => {
    const entries = [
      entry({ id: 'a', productId: 'p1', position: 0 }),
      entry({ id: 'b', productId: 'p2', position: 1 }),
    ];

    expect(presetEntriesAfterRemove(entries, 'a')).toEqual([{ productId: 'p2', quantity: 1 }]);
  });
});
