export const SHOPPING_LIST_ITEM_REMOVE_SWIPE_THRESHOLD_PX = 72;

const SHOPPING_SWIPE_CAPTURE_DISTANCE_PX = 8;

/** @deprecated Use SHOPPING_LIST_ITEM_REMOVE_SWIPE_THRESHOLD_PX */
export const SHOPPING_PURCHASE_SWIPE_THRESHOLD_PX = SHOPPING_LIST_ITEM_REMOVE_SWIPE_THRESHOLD_PX;

export function shouldCaptureShoppingListItemRemoveSwipe(
  deltaXPx: number,
  deltaYPx: number,
): boolean {
  return deltaXPx > SHOPPING_SWIPE_CAPTURE_DISTANCE_PX && deltaXPx > Math.abs(deltaYPx);
}

/** @deprecated Use shouldCaptureShoppingListItemRemoveSwipe */
export function shouldCaptureShoppingPurchaseSwipe(deltaXPx: number, deltaYPx: number): boolean {
  return shouldCaptureShoppingListItemRemoveSwipe(deltaXPx, deltaYPx);
}

export function shouldRemoveShoppingListItemFromSwipe(deltaXPx: number): boolean {
  return deltaXPx >= SHOPPING_LIST_ITEM_REMOVE_SWIPE_THRESHOLD_PX;
}

/** @deprecated Use shouldRemoveShoppingListItemFromSwipe */
export function shouldPurchaseFromSwipe(deltaXPx: number): boolean {
  return shouldRemoveShoppingListItemFromSwipe(deltaXPx);
}
