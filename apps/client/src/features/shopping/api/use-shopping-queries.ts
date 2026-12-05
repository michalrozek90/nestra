import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { AddShoppingListItem } from '@nestra/contracts';

import { logger } from '@/infrastructure/logging/logger';
import {
  addShoppingListItem,
  listShoppingLists,
  listShoppingProductSuggestions,
} from './shopping-api';
import { shoppingQueryKeys } from './shopping-query-keys';

export function useShoppingListsQuery() {
  return useQuery({
    queryKey: shoppingQueryKeys.lists,
    queryFn: listShoppingLists,
    refetchOnWindowFocus: true,
  });
}

export function useShoppingProductSuggestionsQuery(query: string) {
  return useQuery({
    queryKey: shoppingQueryKeys.suggestions(query),
    queryFn: () => listShoppingProductSuggestions(query),
    refetchOnWindowFocus: true,
  });
}

export function useAddShoppingListItemMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: { readonly listId: string; readonly item: AddShoppingListItem }) =>
      addShoppingListItem(input.listId, input.item),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: shoppingQueryKeys.suggestionsRoot });
      await queryClient.invalidateQueries({ queryKey: shoppingQueryKeys.lists });
    },
    onError: (error: unknown, input) => {
      logger.error('Shopping-list product could not be added from suggestions', error, {
        operation: 'addShoppingListItem',
        listId: input.listId,
      });
    },
  });
}
