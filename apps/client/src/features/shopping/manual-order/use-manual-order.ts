import type { ShoppingList, ShoppingListSortMode } from '@nestra/contracts';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';

import { logger } from '@/infrastructure/logging/logger';

import {
  getShoppingList,
  listShoppingLists,
  replaceShoppingListOrder,
  updateShoppingListSortMode,
} from './manual-order-api';

const manualOrderRoot = 'shopping-manual-order';

export function useManualOrder(userId: string) {
  const queryClient = useQueryClient();
  const queryKey = [manualOrderRoot, userId] as const;

  useEffect(() => {
    queryClient.removeQueries({
      predicate: (query) => query.queryKey[0] === manualOrderRoot && query.queryKey[1] !== userId,
    });
  }, [queryClient, userId]);

  const orderQuery = useQuery({
    queryKey,
    queryFn: async ({ signal }) => {
      const summaries = await listShoppingLists(signal);
      const activeList = summaries[0];

      return activeList === undefined ? null : getShoppingList(activeList.id, signal);
    },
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
    onSuccess: (list) => {
      queryClient.setQueryData<ShoppingList | null>(queryKey, list);
    },
    onError: (error: unknown, command) => {
      logger.error('Shopping list order could not be saved', error, { operation: command.kind });
    },
  });

  return { orderQuery, mutation };
}
