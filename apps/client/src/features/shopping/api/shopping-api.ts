import {
  addShoppingListItemEnsuringListSchema,
  addShoppingListItemSchema,
  shoppingListSchema,
  shoppingListSummaryListSchema,
  shoppingProductListSchema,
  shoppingProductSuggestionQuerySchema,
  type AddShoppingListItem,
  type AddShoppingListItemEnsuringList,
  type ShoppingList,
  type ShoppingListSummaryList,
  type ShoppingProductList,
} from '@nestra/contracts';

import { apiClient } from '@/infrastructure/api/api-client';

export async function listShoppingLists(): Promise<ShoppingListSummaryList> {
  const response = await apiClient.get<unknown>('/shopping/lists');
  return shoppingListSummaryListSchema.parse(response.data);
}

export async function listShoppingProductSuggestions(query: string): Promise<ShoppingProductList> {
  const suggestionQuery = shoppingProductSuggestionQuerySchema.parse(
    query.length === 0 ? {} : { query },
  );
  const response = await apiClient.get<unknown>('/shopping/products/suggestions', {
    params: suggestionQuery,
  });
  return shoppingProductListSchema.parse(response.data);
}

export async function addShoppingListItemEnsuringList(
  input: AddShoppingListItemEnsuringList,
): Promise<ShoppingList> {
  const validatedInput = addShoppingListItemEnsuringListSchema.parse(input);
  const response = await apiClient.post<unknown>('/shopping/lists/with-item', validatedInput);
  return shoppingListSchema.parse(response.data);
}

export async function addShoppingListItem(
  listId: string,
  item: AddShoppingListItem,
): Promise<ShoppingList> {
  const validatedItem = addShoppingListItemSchema.parse(item);
  const response = await apiClient.post<unknown>(`/shopping/lists/${listId}/items`, validatedItem);
  return shoppingListSchema.parse(response.data);
}
