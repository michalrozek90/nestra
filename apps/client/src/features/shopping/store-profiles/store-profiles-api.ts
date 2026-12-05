import {
  createShoppingStoreProfileSchema,
  replaceShoppingStoreProfileOrderSchema,
  shoppingCategoryListSchema,
  shoppingStoreProfileCollectionSchema,
  shoppingStoreProfileSchema,
  shoppingStoreProfileSelectionSchema,
  updateShoppingStoreProfileSchema,
  type ShoppingCategoryList,
  type ShoppingStoreProfile,
  type ShoppingStoreProfileCollection,
} from '@nestra/contracts';

import { apiClient } from '@/infrastructure/api/api-client';

const storeProfilesPath = '/shopping/store-profiles';

export type StoreProfilesSnapshot = {
  readonly collection: ShoppingStoreProfileCollection;
  readonly categories: ShoppingCategoryList;
};

export type StoreProfileCommand =
  | { readonly kind: 'create'; readonly name: string }
  | { readonly kind: 'rename'; readonly profileId: string; readonly name: string }
  | { readonly kind: 'select'; readonly profileId: string }
  | { readonly kind: 'delete'; readonly profileId: string }
  | {
      readonly kind: 'reorder';
      readonly profileId: string;
      readonly categoryIds: readonly string[];
    };

export type StoreProfileChange =
  | { readonly kind: 'saved'; readonly profile: ShoppingStoreProfile }
  | { readonly kind: 'selected'; readonly profileId: string }
  | { readonly kind: 'deleted'; readonly profileId: string };

export async function fetchStoreProfiles(signal: AbortSignal): Promise<StoreProfilesSnapshot> {
  const [profilesResponse, categoriesResponse] = await Promise.all([
    apiClient.get<unknown>(storeProfilesPath, { signal }),
    apiClient.get<unknown>('/shopping/categories', { signal }),
  ]);

  return {
    collection: shoppingStoreProfileCollectionSchema.parse(profilesResponse.data),
    categories: shoppingCategoryListSchema.parse(categoriesResponse.data),
  };
}

export async function saveStoreProfile(command: StoreProfileCommand): Promise<StoreProfileChange> {
  switch (command.kind) {
    case 'create': {
      const payload = createShoppingStoreProfileSchema.parse({ name: command.name });
      const response = await apiClient.post<unknown>(storeProfilesPath, payload);
      return { kind: 'saved', profile: shoppingStoreProfileSchema.parse(response.data) };
    }
    case 'rename': {
      const payload = updateShoppingStoreProfileSchema.parse({ name: command.name });
      const response = await apiClient.patch<unknown>(
        `${storeProfilesPath}/${command.profileId}`,
        payload,
      );
      return { kind: 'saved', profile: shoppingStoreProfileSchema.parse(response.data) };
    }
    case 'select': {
      const response = await apiClient.post<unknown>(
        `${storeProfilesPath}/${command.profileId}/selection`,
      );
      const selection = shoppingStoreProfileSelectionSchema.parse(response.data);
      return { kind: 'selected', profileId: selection.lastSelectedProfileId };
    }
    case 'delete':
      await apiClient.delete(`${storeProfilesPath}/${command.profileId}`);
      return { kind: 'deleted', profileId: command.profileId };
    case 'reorder': {
      const payload = replaceShoppingStoreProfileOrderSchema.parse({
        categoryIds: command.categoryIds,
      });
      const response = await apiClient.put<unknown>(
        `${storeProfilesPath}/${command.profileId}/categories`,
        payload,
      );
      return { kind: 'saved', profile: shoppingStoreProfileSchema.parse(response.data) };
    }
  }
}
