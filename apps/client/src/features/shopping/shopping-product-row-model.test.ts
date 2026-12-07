import { SHOPPING_LIST_ITEM_LIMIT } from '@nestra/contracts';
import { describe, expect, it } from 'vitest';

import {
  SHOPPING_PRODUCT_ROW_HEIGHT_PX,
  buildShoppingListQuantityUpdate,
  getShoppingProductRowHeightPx,
  getShoppingProductRowItemLayout,
  nextShoppingListQuantity,
  planShoppingProductEntryUpdate,
  shoppingProductEntryEditor,
} from './shopping-product-row-model';

describe('nextShoppingListQuantity', () => {
  it('does not let the decrement control reach 0', () => {
    expect(nextShoppingListQuantity(1, 'decrement')).toBeNull();
    expect(nextShoppingListQuantity(2, 'decrement')).toBe(1);
  });

  it('stops the increment control at 999', () => {
    expect(nextShoppingListQuantity(999, 'increment')).toBeNull();
    expect(nextShoppingListQuantity(998, 'increment')).toBe(999);
  });
});

describe('buildShoppingListQuantityUpdate', () => {
  it('returns a quantity patch within bounds and null when a control would cross a boundary', () => {
    expect(buildShoppingListQuantityUpdate(3, 'increment')).toEqual({ quantity: 4 });
    expect(buildShoppingListQuantityUpdate(2, 'decrement')).toEqual({ quantity: 1 });
    expect(buildShoppingListQuantityUpdate(1, 'decrement')).toBeNull();
    expect(buildShoppingListQuantityUpdate(999, 'increment')).toBeNull();
  });
});

describe('shopping product row layout', () => {
  it('gives the maximum list a stable virtualized offset', () => {
    const lastIndex = SHOPPING_LIST_ITEM_LIMIT - 1;
    expect(getShoppingProductRowItemLayout(1, null, lastIndex)).toEqual({
      length: SHOPPING_PRODUCT_ROW_HEIGHT_PX,
      offset: SHOPPING_PRODUCT_ROW_HEIGHT_PX * lastIndex,
      index: lastIndex,
    });
  });

  it('grows the single-line row with the accessibility text size', () => {
    expect(getShoppingProductRowHeightPx(2)).toBe(SHOPPING_PRODUCT_ROW_HEIGHT_PX * 2);
    expect(getShoppingProductRowItemLayout(2, null, 3)).toEqual({
      length: SHOPPING_PRODUCT_ROW_HEIGHT_PX * 2,
      offset: SHOPPING_PRODUCT_ROW_HEIGHT_PX * 2 * 3,
      index: 3,
    });
    expect(getShoppingProductRowHeightPx(0)).toBe(SHOPPING_PRODUCT_ROW_HEIGHT_PX);
  });

  it('edits the product name in a wrapping field', () => {
    expect(shoppingProductEntryEditor).toEqual({
      maxLength: 30,
      multiline: true,
      scrollEnabled: false,
    });
    expect(
      planShoppingProductEntryUpdate({
        currentName: 'Milk',
        draftName: '  Oat milk  ',
      }),
    ).toEqual({ name: 'Oat milk' });
    expect(
      planShoppingProductEntryUpdate({
        currentName: 'Milk',
        draftName: '   ',
      }),
    ).toBeNull();
    expect(
      planShoppingProductEntryUpdate({
        currentName: 'Milk',
        draftName: 'Milk',
      }),
    ).toBeNull();
  });
});
