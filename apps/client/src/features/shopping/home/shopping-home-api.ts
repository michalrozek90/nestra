import {
  createShoppingListFromPresetSchema,
  createShoppingListSchema,
  shoppingListSchema,
  shoppingListSummaryListSchema,
  shoppingPresetSummaryListSchema,
  updateShoppingListSchema,
  type ShoppingList,
  type ShoppingListSummaryList,
  type ShoppingPresetSummaryList,
} from '@nestra/contracts';
import { isAxiosError } from 'axios';

import { apiClient } from '@/infrastructure/api/api-client';

export type ShoppingHome = {
  readonly lists: ShoppingListSummaryList;
  readonly presets: ShoppingPresetSummaryList;
};

export type ShoppingListCommand =
  | { readonly kind: 'create'; readonly name: string }
  | { readonly kind: 'createFromPreset'; readonly presetId: string; readonly name: string }
  | { readonly kind: 'rename'; readonly listId: string; readonly name: string };

export async function fetchShoppingHome(signal: AbortSignal): Promise<ShoppingHome> {
  const [listsResponse, presetsResponse] = await Promise.all([
    apiClient.get<unknown>('/shopping/lists', { signal }),
    apiClient.get<unknown>('/shopping/presets', { signal }),
  ]);

  return {
    lists: shoppingListSummaryListSchema.parse(listsResponse.data),
    presets: shoppingPresetSummaryListSchema.parse(presetsResponse.data),
  };
}

export async function fetchShoppingList(
  listId: string,
  signal: AbortSignal,
): Promise<ShoppingList> {
  const response = await apiClient.get<unknown>(`/shopping/lists/${listId}`, { signal });
  return shoppingListSchema.parse(response.data);
}

export async function saveShoppingList(command: ShoppingListCommand): Promise<ShoppingList> {
  if (command.kind === 'create') {
    const response = await apiClient.post<unknown>(
      '/shopping/lists',
      createShoppingListSchema.parse({ name: command.name }),
    );
    return shoppingListSchema.parse(response.data);
  }

  if (command.kind === 'createFromPreset') {
    const response = await apiClient.post<unknown>(
      '/shopping/lists/from-preset',
      createShoppingListFromPresetSchema.parse({
        presetId: command.presetId,
        name: command.name,
      }),
    );
    return shoppingListSchema.parse(response.data);
  }

  const response = await apiClient.patch<unknown>(
    `/shopping/lists/${command.listId}`,
    updateShoppingListSchema.parse({ name: command.name }),
  );
  return shoppingListSchema.parse(response.data);
}

export async function assignShoppingListStoreProfile(
  listId: string,
  storeProfileId: string,
): Promise<ShoppingList> {
  const response = await apiClient.patch<unknown>(
    `/shopping/lists/${listId}`,
    updateShoppingListSchema.parse({ storeProfileId }),
  );

  return shoppingListSchema.parse(response.data);
}

export async function deleteShoppingList(listId: string): Promise<void> {
  try {
    await apiClient.delete(`/shopping/lists/${listId}`);
  } catch (error: unknown) {
    if (isAxiosError(error) && error.response?.status === 404) {
      return;
    }

    throw error;
  }
}

export async function deleteShoppingPreset(presetId: string): Promise<void> {
  try {
    await apiClient.delete(`/shopping/presets/${presetId}`);
  } catch (error: unknown) {
    if (isAxiosError(error) && error.response?.status === 404) {
      return;
    }

    throw error;
  }
}

export function isShoppingListMissing(error: unknown): boolean {
  return isAxiosError(error) && error.response?.status === 404;
}
