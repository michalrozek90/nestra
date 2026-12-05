import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';

import { logger } from '@/infrastructure/logging/logger';

import {
  fetchStoreProfiles,
  type StoreProfilesSnapshot,
} from '../store-profiles/store-profiles-api';
import {
  assignShoppingListStoreProfile,
  getShoppingList,
  listShoppingLists,
} from './shopping-list-order-api';

const shoppingListOrderRoot = 'shopping-list-order';

function shoppingListOrderKey(userId: string) {
  return [shoppingListOrderRoot, userId] as const;
}

export function useShoppingListOrder(userId: string) {
  const queryClient = useQueryClient();
  const queryKey = shoppingListOrderKey(userId);

  useEffect(() => {
    queryClient.removeQueries({
      predicate: (query) => {
        const [root, accountId] = query.queryKey;

        return root === shoppingListOrderRoot && accountId !== userId;
      },
    });
  }, [queryClient, userId]);

  const orderQuery = useQuery({
    queryKey,
    queryFn: async ({ signal }) => {
      const [summaries, profiles] = await Promise.all([
        listShoppingLists(signal),
        fetchStoreProfiles(signal),
      ]);
      const activeList = summaries[0];
      const list = activeList === undefined ? null : await getShoppingList(activeList.id, signal);

      return { list, profiles };
    },
    refetchOnWindowFocus: true,
  });
  const mutation = useMutation({
    mutationFn: (input: { readonly listId: string; readonly storeProfileId: string }) =>
      assignShoppingListStoreProfile(input.listId, input.storeProfileId),
    onSuccess: (list) => {
      queryClient.setQueryData<{
        readonly list: typeof list | null;
        readonly profiles: StoreProfilesSnapshot;
      }>(queryKey, (current) => (current ? { ...current, list } : current));
    },
    onError: (error: unknown, input) => {
      logger.error('Shopping list store profile could not be saved', error, {
        operation: 'assignShoppingListStoreProfile',
        listId: input.listId,
      });
    },
  });

  return { orderQuery, mutation };
}
