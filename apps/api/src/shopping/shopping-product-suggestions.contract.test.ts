import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  findRememberedShoppingProductIdByDraftName,
  getInlineShoppingProductCompletion,
  rankRememberedShoppingProducts,
  resolveShoppingProductAddition,
  SHOPPING_PRODUCT_SUGGESTION_LIMIT,
  type ShoppingProductSuggestionCandidate,
} from '@nestra/contracts';

const rankedAt = new Date('2026-12-05T12:00:00.000Z');
const usedToday = '2026-12-05T08:00:00.000Z';
const usedYesterday = '2026-12-04T08:00:00.000Z';
const usedLongAgo = '2024-01-01T00:00:00.000Z';

function rememberedProduct(
  product: Partial<ShoppingProductSuggestionCandidate> &
    Pick<ShoppingProductSuggestionCandidate, 'id' | 'name'>,
): ShoppingProductSuggestionCandidate {
  return {
    usageCount: 0,
    lastUsedAt: null,
    archivedAt: null,
    ...product,
  };
}

function rankedIds(
  products: readonly ShoppingProductSuggestionCandidate[],
  query: string,
): readonly string[] {
  return rankRememberedShoppingProducts(products, query, rankedAt).map((product) => product.id);
}

describe('remembered product suggestions', () => {
  it('ranks an empty field by frequency and recency, then recent use and name', () => {
    const products = [
      rememberedProduct({
        id: 'stale-favorite',
        name: 'Flour',
        usageCount: 100,
        lastUsedAt: usedLongAgo,
      }),
      rememberedProduct({
        id: 'used-yesterday',
        name: 'Butter',
        usageCount: 2,
        lastUsedAt: usedYesterday,
      }),
      rememberedProduct({
        id: 'used-today',
        name: 'Eggs',
        usageCount: 1,
        lastUsedAt: usedToday,
      }),
      rememberedProduct({ id: 'banana', name: 'Banana' }),
      rememberedProduct({ id: 'apple', name: 'Apple' }),
    ];

    assert.deepEqual(rankedIds(products, ''), [
      'used-today',
      'used-yesterday',
      'stale-favorite',
      'apple',
      'banana',
    ]);
    assert.deepEqual(rankedIds(products, '   '), rankedIds(products, ''));
  });

  it('keeps stronger text matches ahead of weaker matches with higher usage', () => {
    const products = [
      rememberedProduct({
        id: 'exact',
        name: 'Milk',
        usageCount: 1,
        lastUsedAt: usedToday,
      }),
      rememberedProduct({
        id: 'prefix',
        name: 'Milk chocolate',
        usageCount: 90,
        lastUsedAt: usedToday,
      }),
      rememberedProduct({
        id: 'substring',
        name: 'Buttermilk',
        usageCount: 90,
        lastUsedAt: usedToday,
      }),
      rememberedProduct({
        id: 'oat',
        name: 'Oat milk',
        usageCount: 1,
        lastUsedAt: usedToday,
      }),
      rememberedProduct({
        id: 'goat',
        name: 'Goat cheese',
        usageCount: 80,
        lastUsedAt: usedToday,
      }),
    ];

    assert.deepEqual(rankedIds(products, '  MILK '), ['exact', 'prefix', 'substring', 'oat']);
    assert.deepEqual(rankedIds(products, 'oat'), ['oat', 'goat']);
  });

  it('returns the same order for the same usage and query, and caps the list at ten', () => {
    const products = Array.from({ length: SHOPPING_PRODUCT_SUGGESTION_LIMIT + 1 }, (_, index) => {
      const sequence = String(index + 1).padStart(2, '0');
      return rememberedProduct({ id: `product-${sequence}`, name: `Product ${sequence}` });
    });
    const archivedProduct = rememberedProduct({
      id: 'archived',
      name: 'Product 00',
      archivedAt: usedToday,
    });
    const firstOrder = rankedIds([archivedProduct, ...products], '');
    const secondOrder = rankedIds([archivedProduct, ...products], '');

    assert.equal(firstOrder.length, SHOPPING_PRODUCT_SUGGESTION_LIMIT);
    assert.deepEqual(firstOrder, secondOrder);
    assert.equal(firstOrder.includes('archived'), false);
    assert.equal(firstOrder.includes('product-11'), false);
    assert.equal(firstOrder[0], 'product-01');
  });

  it('reuses a selected product id and still accepts a new free-text name', () => {
    assert.deepEqual(
      resolveShoppingProductAddition({
        selectedProductId: 'remembered-milk',
        draftName: 'Something else',
      }),
      { productId: 'remembered-milk' },
    );
    assert.deepEqual(
      resolveShoppingProductAddition({
        selectedProductId: null,
        draftName: '  Jajka   12   sztuk ',
      }),
      { name: 'Jajka 12 sztuk' },
    );
    assert.equal(
      resolveShoppingProductAddition({ selectedProductId: null, draftName: '   ' }),
      null,
    );
  });

  it('offers inline ghost text only for prefix matches that are not yet complete', () => {
    const products = [rememberedProduct({ id: 'eggs', name: 'Jajka' })];

    assert.deepEqual(getInlineShoppingProductCompletion('Jaj', products), {
      productId: 'eggs',
      fullName: 'Jajka',
      ghostSuffix: 'ka',
    });
    assert.equal(getInlineShoppingProductCompletion('', products), null);
    assert.equal(getInlineShoppingProductCompletion('Jajka', products), null);
  });

  it('resolves remembered product ids only for fully entered suggestion names', () => {
    const products = [rememberedProduct({ id: 'eggs', name: 'Jajka' })];

    assert.equal(findRememberedShoppingProductIdByDraftName('Jaj', products), null);
    assert.equal(findRememberedShoppingProductIdByDraftName('Jajka', products), 'eggs');
  });
});
