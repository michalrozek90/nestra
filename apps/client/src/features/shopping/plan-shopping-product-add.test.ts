import { describe, expect, it } from 'vitest';

import { getShoppingAddControls, planShoppingProductAdd } from './plan-shopping-product-add';

const listId = '33333333-3333-4333-8333-333333333333';
const productId = '44444444-4444-4444-8444-444444444444';
const defaultListName = 'Shopping list';

describe('planShoppingProductAdd', () => {
  it('starts a list and adds free text when the account has no list', () => {
    expect(
      planShoppingProductAdd({
        selectedProductId: null,
        draftName: '  eggs  ',
        existingListId: null,
        newListName: defaultListName,
      }),
    ).toEqual({
      kind: 'create-list-then-add',
      listName: defaultListName,
      item: { name: 'eggs' },
    });
  });

  it('starts a list and adds the selected remembered product when the account has no list', () => {
    expect(
      planShoppingProductAdd({
        selectedProductId: productId,
        draftName: '',
        existingListId: null,
        newListName: defaultListName,
      }),
    ).toEqual({
      kind: 'create-list-then-add',
      listName: defaultListName,
      item: { productId },
    });
  });

  it('adds free text to the existing list without creating another list', () => {
    expect(
      planShoppingProductAdd({
        selectedProductId: null,
        draftName: 'Milk',
        existingListId: listId,
        newListName: defaultListName,
      }),
    ).toEqual({
      kind: 'add-to-list',
      listId,
      item: { name: 'Milk' },
    });
  });

  it('does not add a blank name', () => {
    expect(
      planShoppingProductAdd({
        selectedProductId: null,
        draftName: '   ',
        existingListId: null,
        newListName: defaultListName,
      }),
    ).toBeNull();
  });
});

describe('getShoppingAddControls', () => {
  it('enables free text and suggestions before any list exists', () => {
    const controls = getShoppingAddControls({
      listsReady: true,
      isSubmitting: false,
      draftName: 'eggs',
      existingListId: null,
      newListName: defaultListName,
    });

    expect(controls.canAddFreeText).toBe(true);
    expect(controls.canSelectSuggestion).toBe(true);
    expect(controls.freeTextPlan?.kind).toBe('create-list-then-add');
  });

  it('keeps add disabled until the list query has resolved', () => {
    const controls = getShoppingAddControls({
      listsReady: false,
      isSubmitting: false,
      draftName: 'eggs',
      existingListId: null,
      newListName: defaultListName,
    });

    expect(controls.canAddFreeText).toBe(false);
    expect(controls.canSelectSuggestion).toBe(false);
  });
});
