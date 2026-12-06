import {
  createShoppingPresetFromListSchema,
  createShoppingPresetSchema,
  replaceShoppingPresetEntriesSchema,
  shoppingPresetSchema,
  updateShoppingPresetSchema,
  type CreateShoppingPreset,
  type CreateShoppingPresetFromList,
  type ReplaceShoppingPresetEntries,
  type ShoppingPreset,
  type UpdateShoppingPreset,
} from '@nestra/contracts';
import { isAxiosError } from 'axios';

import { apiClient } from '@/infrastructure/api/api-client';

export async function fetchShoppingPreset(
  presetId: string,
  signal: AbortSignal,
): Promise<ShoppingPreset> {
  const response = await apiClient.get<unknown>(`/shopping/presets/${presetId}`, { signal });
  return shoppingPresetSchema.parse(response.data);
}

export async function createShoppingPreset(input: CreateShoppingPreset): Promise<ShoppingPreset> {
  const response = await apiClient.post<unknown>(
    '/shopping/presets',
    createShoppingPresetSchema.parse(input),
  );
  return shoppingPresetSchema.parse(response.data);
}

export async function createShoppingPresetFromList(
  input: CreateShoppingPresetFromList,
): Promise<ShoppingPreset> {
  const response = await apiClient.post<unknown>(
    '/shopping/presets/from-list',
    createShoppingPresetFromListSchema.parse(input),
  );
  return shoppingPresetSchema.parse(response.data);
}

export async function updateShoppingPreset(
  presetId: string,
  input: UpdateShoppingPreset,
): Promise<ShoppingPreset> {
  const response = await apiClient.patch<unknown>(
    `/shopping/presets/${presetId}`,
    updateShoppingPresetSchema.parse(input),
  );
  return shoppingPresetSchema.parse(response.data);
}

export async function replaceShoppingPresetEntries(
  presetId: string,
  replacement: ReplaceShoppingPresetEntries,
): Promise<ShoppingPreset> {
  const response = await apiClient.put<unknown>(
    `/shopping/presets/${presetId}/entries`,
    replaceShoppingPresetEntriesSchema.parse(replacement),
  );
  return shoppingPresetSchema.parse(response.data);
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

export function isShoppingPresetMissing(error: unknown): boolean {
  return isAxiosError(error) && error.response?.status === 404;
}
