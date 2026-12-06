import {
  applyShoppingListPresetsSchema,
  shoppingListSchema,
  shoppingListSummaryListSchema,
  shoppingPresetSummaryListSchema,
  updateShoppingListItemSchema,
  type ShoppingList,
  type ShoppingListSummaryList,
  type ShoppingPresetSummaryList,
  type UpdateShoppingListItem,
} from '@nestra/contracts';
import { isAxiosError } from 'axios';

import { apiClient } from '@/infrastructure/api/api-client';

export async function listShoppingListSummaries(): Promise<ShoppingListSummaryList> {
  const response = await apiClient.get<unknown>('/shopping/lists');
  return shoppingListSummaryListSchema.parse(response.data);
}

export async function getShoppingList(listId: string): Promise<ShoppingList> {
  const response = await apiClient.get<unknown>(`/shopping/lists/${listId}`);
  return shoppingListSchema.parse(response.data);
}

export async function listShoppingPresetSummaries(): Promise<ShoppingPresetSummaryList> {
  const response = await apiClient.get<unknown>('/shopping/presets');
  return shoppingPresetSummaryListSchema.parse(response.data);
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

export async function removeShoppingListItem(listId: string, itemId: string): Promise<void> {
  try {
    await apiClient.delete(`/shopping/lists/${listId}/items/${itemId}`);
  } catch (error: unknown) {
    if (isAxiosError(error) && error.response?.status === 404) {
      return;
    }

    throw error;
  }
}

export async function applyShoppingListPreset(
  listId: string,
  presetId: string,
): Promise<ShoppingList> {
  const response = await apiClient.post<unknown>(
    `/shopping/lists/${listId}/presets`,
    applyShoppingListPresetsSchema.parse({ presetIds: [presetId] }),
  );
  return shoppingListSchema.parse(response.data);
}
