import { describe, expect, it } from 'vitest';

import {
  SHOPPING_PURCHASE_SWIPE_THRESHOLD_PX,
  shouldCaptureShoppingPurchaseSwipe,
  shouldPurchaseFromSwipe,
} from './shopping-product-swipe';

describe('shopping product purchase swipe', () => {
  it('captures only a deliberate left-to-right horizontal gesture', () => {
    expect(shouldCaptureShoppingPurchaseSwipe(9, 2)).toBe(true);
    expect(shouldCaptureShoppingPurchaseSwipe(7, 0)).toBe(false);
    expect(shouldCaptureShoppingPurchaseSwipe(-20, 1)).toBe(false);
    expect(shouldCaptureShoppingPurchaseSwipe(20, 24)).toBe(false);
  });

  it('purchases only after the row crosses the completion threshold', () => {
    expect(shouldPurchaseFromSwipe(SHOPPING_PURCHASE_SWIPE_THRESHOLD_PX - 1)).toBe(false);
    expect(shouldPurchaseFromSwipe(SHOPPING_PURCHASE_SWIPE_THRESHOLD_PX)).toBe(true);
  });
});
