import type { ShoppingCategory } from '@nestra/contracts';
import { describe, expect, it } from 'vitest';

import { getCategoryDropIndex, getOrderedCategories, moveStoreCategory } from './category-order';

const categoryIds = ['produce', 'bakery', 'dairy', 'other'] as const;

describe('store category order', () => {
  it('moves Other into the middle and keeps every other category in order', () => {
    expect(moveStoreCategory(categoryIds, 3, 1)).toEqual(['produce', 'other', 'bakery', 'dairy']);
    expect(moveStoreCategory(categoryIds, 3, 3)).toBe(categoryIds);
    expect(moveStoreCategory(categoryIds, 0, -1)).toBe(categoryIds);
    expect(moveStoreCategory(categoryIds, 3, 4)).toBe(categoryIds);
  });

  it('uses the measured centers when rows have different heights', () => {
    const bounds = new Map([
      ['produce', { y: 0, height: 48 }],
      ['bakery', { y: 48, height: 72 }],
      ['dairy', { y: 120, height: 48 }],
      ['other', { y: 168, height: 56 }],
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

    expect(getOrderedCategories(categories, ['other', 'produce', 'dairy', 'bakery'])).toEqual({
      categories: [categories[3], categories[0], categories[2], categories[1]],
      isComplete: true,
    });
    expect(getOrderedCategories(categories, ['dairy', 'removed', 'produce'])).toEqual({
      categories: [categories[2], categories[0], categories[1], categories[3]],
      isComplete: false,
    });
  });
});
