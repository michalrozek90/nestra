import { describe, expect, it } from 'vitest';

import {
  shoppingLandingScreenUsesOuterScroll,
  shoppingProductListFlatListScrollProps,
  shoppingProductListSectionUsesFlexGrowth,
} from './shopping-landing-layout';

describe('shopping landing scroll layout', () => {
  it('scrolls the Shopping landing screen with an outer container', () => {
    expect(shoppingLandingScreenUsesOuterScroll()).toBe(true);
  });

  it('lets the embedded product list grow inside the outer scroll view', () => {
    expect(shoppingProductListSectionUsesFlexGrowth('embedded')).toBe(false);
    expect(shoppingProductListFlatListScrollProps('embedded')).toEqual({
      nestedScrollEnabled: true,
      scrollEnabled: false,
    });
  });

  it('keeps standalone and detail lists independently scrollable', () => {
    expect(shoppingProductListSectionUsesFlexGrowth('standalone')).toBe(true);
    expect(shoppingProductListSectionUsesFlexGrowth('detail')).toBe(true);
    expect(shoppingProductListFlatListScrollProps('standalone')).toEqual({
      nestedScrollEnabled: false,
      scrollEnabled: true,
    });
    expect(shoppingProductListFlatListScrollProps('detail')).toEqual({
      nestedScrollEnabled: false,
      scrollEnabled: true,
    });
  });
});
