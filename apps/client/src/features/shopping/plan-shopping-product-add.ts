import { resolveShoppingProductAddition, type AddShoppingListItem } from '@nestra/contracts';

export type ShoppingProductAddPlan =
  | {
      readonly kind: 'add-to-list';
      readonly listId: string;
      readonly item: AddShoppingListItem;
    }
  | {
      readonly kind: 'create-list-then-add';
      readonly listName: string;
      readonly item: AddShoppingListItem;
    };

export function planShoppingProductAdd(input: {
  readonly selectedProductId: string | null;
  readonly draftName: string;
  readonly existingListId: string | null;
  readonly newListName: string;
}): ShoppingProductAddPlan | null {
  const item = resolveShoppingProductAddition({
    selectedProductId: input.selectedProductId,
    draftName: input.draftName,
  });

  if (item === null) {
    return null;
  }

  if (input.existingListId === null) {
    return {
      kind: 'create-list-then-add',
      listName: input.newListName,
      item,
    };
  }

  return {
    kind: 'add-to-list',
    listId: input.existingListId,
    item,
  };
}

export function getShoppingAddControls(input: {
  readonly listsReady: boolean;
  readonly isSubmitting: boolean;
  readonly draftName: string;
  readonly existingListId: string | null;
  readonly newListName: string;
}): {
  readonly freeTextPlan: ShoppingProductAddPlan | null;
  readonly canAddFreeText: boolean;
  readonly canSelectSuggestion: boolean;
} {
  const freeTextPlan = planShoppingProductAdd({
    selectedProductId: null,
    draftName: input.draftName,
    existingListId: input.existingListId,
    newListName: input.newListName,
  });
  const canSubmit = input.listsReady && !input.isSubmitting;

  return {
    freeTextPlan,
    canAddFreeText: canSubmit && freeTextPlan !== null,
    canSelectSuggestion: canSubmit,
  };
}
