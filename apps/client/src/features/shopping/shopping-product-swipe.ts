export const SHOPPING_PURCHASE_SWIPE_THRESHOLD_PX = 72;

const SHOPPING_SWIPE_CAPTURE_DISTANCE_PX = 8;

export function shouldCaptureShoppingPurchaseSwipe(deltaXPx: number, deltaYPx: number): boolean {
  return deltaXPx > SHOPPING_SWIPE_CAPTURE_DISTANCE_PX && deltaXPx > Math.abs(deltaYPx);
}

export function shouldPurchaseFromSwipe(deltaXPx: number): boolean {
  return deltaXPx >= SHOPPING_PURCHASE_SWIPE_THRESHOLD_PX;
}
