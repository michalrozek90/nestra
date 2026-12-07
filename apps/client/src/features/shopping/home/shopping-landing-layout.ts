import { getShoppingProductRowHeightPx } from '../shopping-product-row-model';

export type ShoppingProductListLayout = 'detail' | 'embedded' | 'standalone';

export const EMBEDDED_SHOPPING_LIST_SCROLL_REGRESSION_ITEM_COUNT = 250;

export function shoppingProductListSectionUsesFlexGrowth(
  layout: ShoppingProductListLayout,
): boolean {
  return layout !== 'embedded';
}

export function shouldVirtualizeShoppingProductList(layout: ShoppingProductListLayout): boolean {
  return layout !== 'embedded';
}

export function estimatedEmbeddedShoppingListScrollHeightPx(
  itemCount: number,
  fontScale: number,
): number {
  return itemCount * getShoppingProductRowHeightPx(fontScale);
}

export function embeddedShoppingListExceedsMobileViewport(
  itemCount: number,
  fontScale: number,
  viewportHeightPx: number,
): boolean {
  return estimatedEmbeddedShoppingListScrollHeightPx(itemCount, fontScale) > viewportHeightPx;
}
