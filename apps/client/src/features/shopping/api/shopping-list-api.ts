import {
  shoppingListSchema,
  shoppingListSummaryListSchema,
  updateShoppingListItemSchema,
  type ShoppingList,
  type ShoppingListSummaryList,
  type UpdateShoppingListItem,
} from '@nestra/contracts';

import { apiClient } from '@/infrastructure/api/api-client';

export async function listShoppingListSummaries(): Promise<ShoppingListSummaryList> {
  const response = await apiClient.get<unknown>('/shopping/lists');
  return shoppingListSummaryListSchema.parse(response.data);
}

export async function getShoppingList(listId: string): Promise<ShoppingList> {
  const response = await apiClient.get<unknown>(`/shopping/lists/${listId}`);
  return shoppingListSchema.parse(response.data);
}

export async function updateShoppingListItem(
  listId: string,
  itemId: string,
  item: UpdateShoppingListItem,
): Promise<ShoppingList> {
  const validatedItem = updateShoppingListItemSchema.parse(item);
  const response = await apiClient.patch<unknown>(
    `/shopping/lists/${listId}/items/${itemId}`,
    validatedItem,
  );
  return shoppingListSchema.parse(response.data);
}
