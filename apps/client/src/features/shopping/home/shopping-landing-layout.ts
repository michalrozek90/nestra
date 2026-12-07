export type ShoppingProductListLayout = 'detail' | 'embedded' | 'standalone';

export function shoppingLandingScreenUsesOuterScroll(): true {
  return true;
}

export function shoppingProductListSectionUsesFlexGrowth(
  layout: ShoppingProductListLayout,
): boolean {
  return layout !== 'embedded';
}

export function shoppingProductListFlatListScrollProps(layout: ShoppingProductListLayout): {
  readonly nestedScrollEnabled: boolean;
  readonly scrollEnabled: boolean;
} {
  if (layout === 'embedded') {
    return {
      nestedScrollEnabled: true,
      scrollEnabled: false,
    };
  }

  return {
    nestedScrollEnabled: false,
    scrollEnabled: true,
  };
}
