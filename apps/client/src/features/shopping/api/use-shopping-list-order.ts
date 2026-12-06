import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';

import { logger } from '@/infrastructure/logging/logger';

import { assignShoppingListStoreProfile, fetchShoppingList } from '../home/shopping-home-api';
import { isShoppingListId } from '../home/shopping-home-state';
import {
  fetchStoreProfiles,
  type StoreProfilesSnapshot,
} from '../store-profiles/store-profiles-api';
import { shoppingQueryKeys } from './shopping-query-keys';

const shoppingListOrderRoot = 'shopping-list-order';

function shoppingListOrderKey(userId: string, listId: string) {
  return [shoppingListOrderRoot, userId, listId] as const;
}

export function useShoppingListOrder(userId: string, listId: string) {
  const queryClient = useQueryClient();
  const isListIdValid = isShoppingListId(listId);
  const queryKey = shoppingListOrderKey(userId, listId);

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
    enabled: isListIdValid,
    queryFn: async ({ signal }) => {
      const [list, profiles] = await Promise.all([
        fetchShoppingList(listId, signal),
        fetchStoreProfiles(signal),
      ]);

      return { list, profiles };
    },
    refetchOnWindowFocus: true,
  });
  const mutation = useMutation({
    mutationFn: (input: { readonly listId: string; readonly storeProfileId: string }) =>
      assignShoppingListStoreProfile(input.listId, input.storeProfileId),
    onSuccess: async (list) => {
      queryClient.setQueryData<{
        readonly list: typeof list;
        readonly profiles: StoreProfilesSnapshot;
      }>(queryKey, (current) => (current ? { ...current, list } : current));
      queryClient.setQueryData(shoppingQueryKeys.list(userId, list.id), list);
      await queryClient.invalidateQueries({ queryKey: shoppingQueryKeys.account(userId) });
    },
    onError: (error: unknown, input) => {
      logger.error('Shopping list store profile could not be saved', error, {
        operation: 'assignShoppingListStoreProfile',
        listId: input.listId,
      });
    },
  });

  return { orderQuery, mutation, isListIdValid };
}
