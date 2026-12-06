import type { ShoppingList, ShoppingListSortMode } from '@nestra/contracts';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';

import { logger } from '@/infrastructure/logging/logger';

import { shoppingQueryKeys } from '../api/shopping-query-keys';
import { fetchShoppingList } from '../home/shopping-home-api';
import { isShoppingListId } from '../home/shopping-home-state';
import { replaceShoppingListOrder, updateShoppingListSortMode } from './manual-order-api';

const manualOrderRoot = 'shopping-manual-order';

function manualOrderKey(userId: string, listId: string) {
  return [manualOrderRoot, userId, listId] as const;
}

export function useManualOrder(userId: string, listId: string) {
  const queryClient = useQueryClient();
  const isListIdValid = isShoppingListId(listId);
  const queryKey = manualOrderKey(userId, listId);

  useEffect(() => {
    queryClient.removeQueries({
      predicate: (query) => {
        const [root, accountId] = query.queryKey;

        return root === manualOrderRoot && accountId !== userId;
      },
    });
  }, [queryClient, userId]);

  const orderQuery = useQuery({
    queryKey,
    enabled: isListIdValid,
    queryFn: ({ signal }) => fetchShoppingList(listId, signal),
    refetchOnWindowFocus: true,
  });
  const mutation = useMutation({
    mutationFn: (
      command:
        | {
            readonly kind: 'sort-mode';
            readonly listId: string;
            readonly sortMode: ShoppingListSortMode;
          }
        | { readonly kind: 'order'; readonly listId: string; readonly itemIds: readonly string[] },
    ) =>
      command.kind === 'sort-mode'
        ? updateShoppingListSortMode(command.listId, command.sortMode)
        : replaceShoppingListOrder(command.listId, command.itemIds),
    onSuccess: async (list) => {
      queryClient.setQueryData<ShoppingList>(queryKey, list);
      queryClient.setQueryData(shoppingQueryKeys.list(userId, list.id), list);
      await queryClient.invalidateQueries({ queryKey: shoppingQueryKeys.account(userId) });
    },
    onError: (error: unknown, command) => {
      logger.error('Shopping list order could not be saved', error, { operation: command.kind });
    },
  });

  return { orderQuery, mutation, isListIdValid };
}
