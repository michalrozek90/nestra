import {
  createShoppingProductSchema,
  shoppingProductSchema,
  SHOPPING_OTHER_CATEGORY_ID,
  toShoppingComparisonKey,
  type AddShoppingListItem,
} from '@nestra/contracts';
import { isAxiosError } from 'axios';

import { apiClient } from '@/infrastructure/api/api-client';
import { listShoppingProductSuggestions } from '../api/shopping-api';

export async function rememberShoppingProductForPreset(item: AddShoppingListItem): Promise<string> {
  if (item.productId !== undefined) {
    return item.productId;
  }

  if (item.name === undefined) {
    throw new Error('A preset product needs a remembered product id or a name.');
  }

  return rememberShoppingProductByName(item.name);
}

async function rememberShoppingProductByName(name: string): Promise<string> {
  try {
    const response = await apiClient.post<unknown>(
      '/shopping/products',
      createShoppingProductSchema.parse({ name, categoryId: SHOPPING_OTHER_CATEGORY_ID }),
    );

    return shoppingProductSchema.parse(response.data).id;
  } catch (error: unknown) {
    if (!isAxiosError(error) || error.response?.status !== 409) {
      throw error;
    }

    return findRememberedProductIdByName(name);
  }
}

async function findRememberedProductIdByName(name: string): Promise<string> {
  const nameKey = toShoppingComparisonKey(name);
  const suggestions = await listShoppingProductSuggestions(nameKey);

  const match =
    suggestions.find((product) => toShoppingComparisonKey(product.name) === nameKey) ??
    suggestions[0];

  if (match === undefined) {
    throw new Error('A remembered product with this name could not be resolved.');
  }

  return match.id;
}
