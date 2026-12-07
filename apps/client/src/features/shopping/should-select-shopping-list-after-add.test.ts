import { describe, expect, it } from 'vitest';

import { shouldSelectShoppingListAfterAdd } from './should-select-shopping-list-after-add';

const listA = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const listB = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';

describe('shouldSelectShoppingListAfterAdd', () => {
  it('selects the target list when the user kept the same list during the add', () => {
    expect(
      shouldSelectShoppingListAfterAdd({
        preferredListIdAtSubmit: listA,
        preferredListIdAtCompletion: listA,
        createdNewList: false,
      }),
    ).toBe(true);
  });

  it('selects the target list when the user never picked a list explicitly', () => {
    expect(
      shouldSelectShoppingListAfterAdd({
        preferredListIdAtSubmit: null,
        preferredListIdAtCompletion: null,
        createdNewList: false,
      }),
    ).toBe(true);
  });

  it('keeps the list the user switched to while the add was still in flight', () => {
    expect(
      shouldSelectShoppingListAfterAdd({
        preferredListIdAtSubmit: listA,
        preferredListIdAtCompletion: listB,
        createdNewList: false,
      }),
    ).toBe(false);
    expect(
      shouldSelectShoppingListAfterAdd({
        preferredListIdAtSubmit: null,
        preferredListIdAtCompletion: listB,
        createdNewList: false,
      }),
    ).toBe(false);
  });

  it('selects a list created by the add even if the user switched lists meanwhile', () => {
    expect(
      shouldSelectShoppingListAfterAdd({
        preferredListIdAtSubmit: null,
        preferredListIdAtCompletion: listB,
        createdNewList: true,
      }),
    ).toBe(true);
    expect(
      shouldSelectShoppingListAfterAdd({
        preferredListIdAtSubmit: listA,
        preferredListIdAtCompletion: listB,
        createdNewList: true,
      }),
    ).toBe(true);
  });
});
