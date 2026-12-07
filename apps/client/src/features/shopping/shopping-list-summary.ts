import type { ShoppingList, ShoppingListSummary } from '@nestra/contracts';

export function rememberShoppingListSummary(
  lists: readonly ShoppingListSummary[] | undefined,
  list: ShoppingList,
): ShoppingListSummary[] {
  const summary: ShoppingListSummary = {
    id: list.id,
    name: list.name,
    storeProfileId: list.storeProfileId,
    sortMode: list.sortMode,
    itemCount: list.items.length,
    createdAt: list.createdAt,
    updatedAt: list.updatedAt,
  };

  if (lists === undefined) {
    return [summary];
  }

  const existingIndex = lists.findIndex((entry) => entry.id === list.id);

  if (existingIndex === -1) {
    return [...lists, summary];
  }

  return lists.map((entry) => (entry.id === list.id ? summary : entry));
}
