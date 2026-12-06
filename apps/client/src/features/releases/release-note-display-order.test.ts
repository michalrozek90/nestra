import { describe, expect, it } from 'vitest';

import { orderChangeIdsNewestFirst } from './release-note-display-order';

describe('orderChangeIdsNewestFirst', () => {
  it('returns the newest appended identifier first', () => {
    expect(
      orderChangeIdsNewestFirst(['quietFirstLaunch', 'deleteAccount', 'shoppingModule']),
    ).toEqual(['shoppingModule', 'deleteAccount', 'quietFirstLaunch']);
  });
});
