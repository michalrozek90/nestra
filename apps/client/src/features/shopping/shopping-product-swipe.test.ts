import { describe, expect, it } from 'vitest';

import {
  SHOPPING_LIST_ITEM_REMOVE_SWIPE_THRESHOLD_PX,
  shouldCaptureShoppingListItemRemoveSwipe,
  shouldRemoveShoppingListItemFromSwipe,
} from './shopping-product-swipe';

describe('shopping list item remove swipe', () => {
  it('captures only a deliberate left-to-right horizontal gesture', () => {
    expect(shouldCaptureShoppingListItemRemoveSwipe(9, 2)).toBe(true);
    expect(shouldCaptureShoppingListItemRemoveSwipe(7, 0)).toBe(false);
    expect(shouldCaptureShoppingListItemRemoveSwipe(-20, 1)).toBe(false);
    expect(shouldCaptureShoppingListItemRemoveSwipe(20, 24)).toBe(false);
  });

  it('removes only after the row crosses the completion threshold', () => {
    expect(
      shouldRemoveShoppingListItemFromSwipe(SHOPPING_LIST_ITEM_REMOVE_SWIPE_THRESHOLD_PX - 1),
    ).toBe(false);
    expect(
      shouldRemoveShoppingListItemFromSwipe(SHOPPING_LIST_ITEM_REMOVE_SWIPE_THRESHOLD_PX),
    ).toBe(true);
  });

  it('does not treat vertical scrolling as a remove swipe', () => {
    expect(shouldCaptureShoppingListItemRemoveSwipe(4, 18)).toBe(false);
    expect(shouldRemoveShoppingListItemFromSwipe(4)).toBe(false);
  });
});
