import { describe, expect, it } from 'vitest';

import { manualOrderWithHiddenItems } from './manual-order';

describe('manualOrderWithHiddenItems', () => {
  it('keeps a hidden product at its previous index while the visible products move', () => {
    const order = manualOrderWithHiddenItems(
      ['milk', 'bread', 'eggs'],
      ['eggs', 'milk'],
      new Set(['bread']),
    );

    expect(order).toEqual(['eggs', 'bread', 'milk']);
  });
});
