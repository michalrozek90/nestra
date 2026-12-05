import type { ShoppingList, UpdateShoppingListItem } from '@nestra/contracts';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';

import { useAuth } from '@/infrastructure/auth/auth-provider';
import { logger } from '@/infrastructure/logging/logger';
import {
  getShoppingList,
  listShoppingListSummaries,
  updateShoppingListItem,
} from './shopping-list-api';
import {
  isShoppingListQueryForOtherAccount,
  shoppingListQueryKeys,
} from './shopping-list-query-keys';

function useShoppingUserId(): string | null {
  const { user } = useAuth();
  return user?.id ?? null;
}

function useDropShoppingListQueriesFromOtherAccounts(userId: string | null): void {
  const queryClient = useQueryClient();

  useEffect(() => {
    queryClient.removeQueries({
      predicate: (query) => isShoppingListQueryForOtherAccount(query.queryKey, userId),
    });
  }, [queryClient, userId]);
}

export function useShoppingListSummariesQuery() {
  const userId = useShoppingUserId();
  useDropShoppingListQueriesFromOtherAccounts(userId);

  return useQuery({
    queryKey:
      userId === null
        ? shoppingListQueryKeys.signedOutSummaries
        : shoppingListQueryKeys.summaries(userId),
    queryFn: listShoppingListSummaries,
    enabled: userId !== null,
    refetchOnWindowFocus: true,
  });
}

export function useShoppingListQuery(listId: string | null) {
  const userId = useShoppingUserId();
  useDropShoppingListQueriesFromOtherAccounts(userId);

  return useQuery({
    queryKey:
      userId === null || listId === null
        ? shoppingListQueryKeys.signedOutDetail
        : shoppingListQueryKeys.detail(userId, listId),
    queryFn: () => {
      if (listId === null) {
        throw new Error('A shopping list is required.');
      }

      return getShoppingList(listId);
    },
    enabled: userId !== null && listId !== null,
    refetchOnWindowFocus: true,
  });
}

export function useUpdateShoppingListItemMutation(listId: string | null) {
  const queryClient = useQueryClient();
  const userId = useShoppingUserId();

  return useMutation({
    mutationFn: (input: { readonly itemId: string; readonly item: UpdateShoppingListItem }) => {
      if (listId === null) {
        throw new Error('A shopping list is required.');
      }

      return updateShoppingListItem(listId, input.itemId, input.item);
    },
    onSuccess: async (list: ShoppingList) => {
      if (userId === null) {
        return;
      }

      queryClient.setQueryData(shoppingListQueryKeys.detail(userId, list.id), list);
      await queryClient.invalidateQueries({
        queryKey: shoppingListQueryKeys.summaries(userId),
      });
    },
    onError: async (error: unknown, input) => {
      logger.error('Shopping-list product could not be updated', error, {
        operation: 'updateShoppingListItem',
        ...(listId === null ? {} : { listId }),
        itemId: input.itemId,
      });

      if (userId === null || listId === null) {
        return;
      }

      await queryClient.invalidateQueries({
        queryKey: shoppingListQueryKeys.detail(userId, listId),
      });
    },
  });
}
