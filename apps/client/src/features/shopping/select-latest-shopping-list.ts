import type { ShoppingListSummary } from '@nestra/contracts';

export function selectLatestShoppingList(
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
  const updatedCompare = right.updatedAt.localeCompare(left.updatedAt);

  if (updatedCompare !== 0) {
    return updatedCompare;
  }

  if (left.id < right.id) {
    return -1;
  }

  if (left.id > right.id) {
    return 1;
  }

  return 0;
}
