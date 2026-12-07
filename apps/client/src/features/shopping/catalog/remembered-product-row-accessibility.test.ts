import { describe, expect, it } from 'vitest';

import { rememberedProductRowAccessibilityLabels } from './remembered-product-row-accessibility';

describe('rememberedProductRowAccessibilityLabels', () => {
  it('names each action together with the product', () => {
    expect(
      rememberedProductRowAccessibilityLabels({
        changeCategoryLabel: 'Change category',
        productName: 'Oat milk',
        removeLabel: 'Remove from suggestions',
        renameLabel: 'Rename product',
      }),
    ).toEqual({
      rename: 'Rename product, Oat milk',
      changeCategory: 'Change category, Oat milk',
      remove: 'Remove from suggestions, Oat milk',
    });
  });
});
