import { SHOPPING_OTHER_CATEGORY_ID, type ShoppingCategory } from '@nestra/contracts';
import { describe, expect, it } from 'vitest';

import { getCategoryDropIndex, getOrderedCategories, moveStoreCategory } from './category-order';

const categoryIds = ['produce', 'bakery', 'dairy', SHOPPING_OTHER_CATEGORY_ID] as const;

describe('store category order', () => {
  it('keeps Other last when reordering custom and built-in categories', () => {
    expect(moveStoreCategory(categoryIds, 2, 0)).toEqual([
      'dairy',
      'produce',
      'bakery',
      SHOPPING_OTHER_CATEGORY_ID,
    ]);
    expect(moveStoreCategory(categoryIds, 3, 1)).toBe(categoryIds);
    expect(moveStoreCategory(categoryIds, 0, -1)).toBe(categoryIds);
    expect(moveStoreCategory(categoryIds, 1, 4)).toEqual([
      'produce',
      'bakery',
      'dairy',
      SHOPPING_OTHER_CATEGORY_ID,
    ]);
  });

  it('uses the measured centers when rows have different heights', () => {
    const bounds = new Map([
      ['produce', { y: 0, height: 48 }],
      ['bakery', { y: 48, height: 72 }],
      ['dairy', { y: 120, height: 48 }],
      [SHOPPING_OTHER_CATEGORY_ID, { y: 168, height: 56 }],
    ]);

    expect(getCategoryDropIndex(categoryIds, bounds, 0, 83)).toBe(0);
    expect(getCategoryDropIndex(categoryIds, bounds, 0, 85)).toBe(1);
    expect(getCategoryDropIndex(categoryIds, bounds, 0, 200)).toBe(3);
    expect(getCategoryDropIndex(categoryIds, bounds, 3, 140)).toBe(2);
    expect(getCategoryDropIndex(categoryIds, bounds, 3, -12)).toBe(0);
  });

  it('shows all current categories while marking a stale profile order incomplete', () => {
    const categories: ShoppingCategory[] = categoryIds.map((id) => ({
      id,
      kind: 'custom',
      name: id,
      labels: null,
      builtInKey: null,
      createdAt: '2026-01-01T00:00:00Z',
      updatedAt: '2026-01-01T00:00:00Z',
    }));

    expect(
      getOrderedCategories(categories, [SHOPPING_OTHER_CATEGORY_ID, 'produce', 'dairy', 'bakery']),
    ).toEqual({
      categories: [categories[0], categories[2], categories[1], categories[3]],
      isComplete: true,
    });
    expect(getOrderedCategories(categories, ['dairy', 'removed', 'produce'])).toEqual({
      categories: [categories[2], categories[0], categories[1], categories[3]],
      isComplete: false,
    });
  });
});
