import {
  shoppingListSummaryListSchema,
  shoppingPresetSummaryListSchema,
  type ShoppingListSummaryList,
  type ShoppingPresetSummaryList,
} from '@nestra/contracts';
import { isAxiosError } from 'axios';

import { apiClient } from '@/infrastructure/api/api-client';

export type ShoppingLibrary = {
  readonly lists: ShoppingListSummaryList;
  readonly presets: ShoppingPresetSummaryList;
};

export async function fetchShoppingLibrary(signal: AbortSignal): Promise<ShoppingLibrary> {
  const [listsResponse, presetsResponse] = await Promise.all([
    apiClient.get<unknown>('/shopping/lists', { signal }),
    apiClient.get<unknown>('/shopping/presets', { signal }),
  ]);

  return {
    lists: shoppingListSummaryListSchema.parse(listsResponse.data),
    presets: shoppingPresetSummaryListSchema.parse(presetsResponse.data),
  };
}

export async function deleteShoppingList(listId: string): Promise<void> {
  await deleteIfPresent(`/shopping/lists/${listId}`);
}

export async function deleteShoppingPreset(presetId: string): Promise<void> {
  await deleteIfPresent(`/shopping/presets/${presetId}`);
}

async function deleteIfPresent(path: string): Promise<void> {
  try {
    await apiClient.delete(path);
  } catch (error: unknown) {
    if (isAxiosError(error) && error.response?.status === 404) {
      return;
    }

    throw error;
  }
}
