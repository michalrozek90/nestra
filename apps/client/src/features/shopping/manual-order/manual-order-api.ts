import {
  replaceShoppingListOrderSchema,
  shoppingListSchema,
  shoppingListSummaryListSchema,
  updateShoppingListSchema,
  type ShoppingList,
  type ShoppingListSortMode,
  type ShoppingListSummaryList,
} from '@nestra/contracts';

import { apiClient } from '@/infrastructure/api/api-client';

export async function listShoppingLists(signal: AbortSignal): Promise<ShoppingListSummaryList> {
  const response = await apiClient.get<unknown>('/shopping/lists', { signal });

  return shoppingListSummaryListSchema.parse(response.data);
}

export async function getShoppingList(listId: string, signal: AbortSignal): Promise<ShoppingList> {
  const response = await apiClient.get<unknown>(`/shopping/lists/${listId}`, { signal });

  return shoppingListSchema.parse(response.data);
}

export async function updateShoppingListSortMode(
  listId: string,
  sortMode: ShoppingListSortMode,
): Promise<ShoppingList> {
  const payload = updateShoppingListSchema.parse({ sortMode });
  const response = await apiClient.patch<unknown>(`/shopping/lists/${listId}`, payload);

  return shoppingListSchema.parse(response.data);
}

export async function replaceShoppingListOrder(
  listId: string,
  itemIds: readonly string[],
): Promise<ShoppingList> {
  const payload = replaceShoppingListOrderSchema.parse({ itemIds });
  const response = await apiClient.put<unknown>(`/shopping/lists/${listId}/order`, payload);

  return shoppingListSchema.parse(response.data);
}
