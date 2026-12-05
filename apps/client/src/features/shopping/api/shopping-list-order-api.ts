import {
  shoppingListSchema,
  shoppingListSummaryListSchema,
  updateShoppingListSchema,
  type ShoppingList,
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

export async function assignShoppingListStoreProfile(
  listId: string,
  storeProfileId: string,
): Promise<ShoppingList> {
  const payload = updateShoppingListSchema.parse({ storeProfileId });
  const response = await apiClient.patch<unknown>(`/shopping/lists/${listId}`, payload);

  return shoppingListSchema.parse(response.data);
}
