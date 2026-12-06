import {
  replaceShoppingListOrderSchema,
  shoppingListSchema,
  updateShoppingListSchema,
  type ShoppingList,
  type ShoppingListSortMode,
} from '@nestra/contracts';

import { apiClient } from '@/infrastructure/api/api-client';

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
