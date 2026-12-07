import type { ShoppingListSummary } from '@nestra/contracts';

import { selectActiveShoppingList } from './select-active-shopping-list';

export function resolveSelectedShoppingList(
  lists: readonly ShoppingListSummary[],
  preferredListId: string | null,
): ShoppingListSummary | null {
  if (preferredListId !== null) {
    const preferredList = lists.find((list) => list.id === preferredListId);

    if (preferredList !== undefined) {
      return preferredList;
    }
  }

  return selectActiveShoppingList(lists);
}
