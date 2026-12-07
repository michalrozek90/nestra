import {
  SHOPPING_BUILT_IN_CATEGORY_IDS,
  SHOPPING_OTHER_CATEGORY_ID,
  sortShoppingCategoriesForDisplay,
  sortShoppingCategoryIdsForDisplay,
  type ShoppingCategory,
} from '@nestra/contracts';
import { describe, expect, it } from 'vitest';

function builtInCategory(key: keyof typeof SHOPPING_BUILT_IN_CATEGORY_IDS): ShoppingCategory {
  return {
    id: SHOPPING_BUILT_IN_CATEGORY_IDS[key],
    kind: 'built_in',
    builtInKey: key,
    name: null,
    labels: { en: key, pl: key },
    createdAt: '2026-01-01T00:00:00Z',
    updatedAt: '2026-01-01T00:00:00Z',
  };
}

function customCategory(id: string, name: string): ShoppingCategory {
  return {
    id,
    kind: 'custom',
    builtInKey: null,
    name,
    labels: null,
    createdAt: '2026-02-01T00:00:00Z',
    updatedAt: '2026-02-01T00:00:00Z',
  };
}

describe('sortShoppingCategoriesForDisplay', () => {
  it('keeps custom categories above Other and leaves Other last', () => {
    const snacks = customCategory('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'Snacks');
    const categories = [
      builtInCategory('dairy'),
      builtInCategory('other'),
      snacks,
      builtInCategory('bakery'),
    ];

    expect(sortShoppingCategoryIdsForDisplay(categories)).toEqual([
      SHOPPING_BUILT_IN_CATEGORY_IDS.bakery,
      SHOPPING_BUILT_IN_CATEGORY_IDS.dairy,
      snacks.id,
      SHOPPING_OTHER_CATEGORY_ID,
    ]);
  });

  it('preserves the relative order of non-Other categories', () => {
    const herbs = customCategory('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb', 'Herbs');
    const snacks = customCategory('cccccccc-cccc-4ccc-8ccc-cccccccccccc', 'Snacks');
    const ordered = [
      builtInCategory('fruit_and_vegetables'),
      herbs,
      builtInCategory('meat'),
      snacks,
      builtInCategory('other'),
    ];

    expect(sortShoppingCategoriesForDisplay(ordered).map((category) => category.id)).toEqual([
      SHOPPING_BUILT_IN_CATEGORY_IDS.fruit_and_vegetables,
      SHOPPING_BUILT_IN_CATEGORY_IDS.meat,
      herbs.id,
      snacks.id,
      SHOPPING_OTHER_CATEGORY_ID,
    ]);
  });
});
