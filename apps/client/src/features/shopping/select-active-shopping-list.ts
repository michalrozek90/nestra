import type { ShoppingListSummary } from '@nestra/contracts';

export function selectActiveShoppingList(
  lists: readonly ShoppingListSummary[],
): ShoppingListSummary | null {
  let selectedList: ShoppingListSummary | null = null;

  for (const list of lists) {
    if (selectedList === null || compareShoppingLists(list, selectedList) < 0) {
      selectedList = list;
    }
  }

  return selectedList;
}

function compareShoppingLists(left: ShoppingListSummary, right: ShoppingListSummary): number {
  if (left.updatedAt > right.updatedAt) {
    return -1;
  }

  if (left.updatedAt < right.updatedAt) {
    return 1;
  }

  if (left.id < right.id) {
    return -1;
  }

  if (left.id > right.id) {
    return 1;
  }

  return 0;
}
