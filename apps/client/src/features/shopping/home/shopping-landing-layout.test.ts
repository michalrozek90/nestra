import { describe, expect, it } from 'vitest';

import { SHOPPING_PRODUCT_ROW_HEIGHT_PX } from '../shopping-product-row-model';
import {
  EMBEDDED_SHOPPING_LIST_SCROLL_REGRESSION_ITEM_COUNT,
  embeddedShoppingListExceedsMobileViewport,
  estimatedEmbeddedShoppingListScrollHeightPx,
  shouldVirtualizeShoppingProductList,
  shoppingProductListSectionUsesFlexGrowth,
} from './shopping-landing-layout';

describe('shopping landing scroll layout', () => {
  it('renders embedded product lists without virtualization so the outer screen scroll can expand', () => {
    expect(shouldVirtualizeShoppingProductList('embedded')).toBe(false);
    expect(shoppingProductListSectionUsesFlexGrowth('embedded')).toBe(false);
    expect(shouldVirtualizeShoppingProductList('standalone')).toBe(true);
    expect(shouldVirtualizeShoppingProductList('detail')).toBe(true);
  });

  it('estimates embedded list height from every row for long active lists', () => {
    const itemCount = EMBEDDED_SHOPPING_LIST_SCROLL_REGRESSION_ITEM_COUNT;
    const fontScale = 1;

    expect(estimatedEmbeddedShoppingListScrollHeightPx(itemCount, fontScale)).toBe(
      itemCount * SHOPPING_PRODUCT_ROW_HEIGHT_PX,
    );
    expect(embeddedShoppingListExceedsMobileViewport(itemCount, fontScale, 640)).toBe(true);
  });
});
