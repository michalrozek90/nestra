import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';

import { logger } from '@/infrastructure/logging/logger';

import { useShoppingUndo } from '../undo/shopping-undo-provider';
import {
  deleteShoppingList,
  fetchShoppingHome,
  fetchShoppingList,
  saveShoppingList,
  type ShoppingHome,
  type ShoppingListCommand,
} from './shopping-home-api';
import { isShoppingListId } from './shopping-home-state';

export function useShoppingHome(userId: string) {
  const actions = useShoppingListActions(userId);
  const homeQuery = useQuery({
    queryKey: shoppingHomeQueryKey(userId),
    queryFn: ({ signal }) => fetchShoppingHome(signal),
    refetchOnWindowFocus: true,
  });

  return { homeQuery, ...actions };
}

export function useShoppingList(userId: string, listId: string) {
  const actions = useShoppingListActions(userId);
  const isListIdValid = isShoppingListId(listId);
  const listQuery = useQuery({
    queryKey: shoppingListQueryKey(userId, listId),
    queryFn: ({ signal }) => fetchShoppingList(listId, signal),
    enabled: isListIdValid,
    refetchOnWindowFocus: true,
  });

  return { listQuery, isListIdValid, ...actions };
}

function useShoppingListActions(userId: string) {
  const queryClient = useQueryClient();
  const { pendingRemovals, scheduleRemoval } = useShoppingUndo();
  const mutation = useMutation({
    mutationFn: saveShoppingList,
    networkMode: 'always',
    onSuccess: (list) => {
      queryClient.setQueryData(shoppingListQueryKey(userId, list.id), list);
    },
    onError: (error, command) => {
      logger.error('Shopping list could not be saved', error, { operation: command.kind });
    },
    onSettled: async (_list, _error, command) => {
      await queryClient.invalidateQueries({ queryKey: shoppingHomeQueryKey(userId) });
      if (command.kind === 'rename') {
        await queryClient.invalidateQueries({
          queryKey: shoppingListQueryKey(userId, command.listId),
        });
      }
    },
  });

  useEffect(() => {
    queryClient.removeQueries({
      predicate: (query) => query.queryKey[0] === 'shopping' && query.queryKey[1] !== userId,
    });
  }, [queryClient, userId]);

  async function runCommand(command: ShoppingListCommand) {
    try {
      return await mutation.mutateAsync(command);
    } catch {
      return null;
    }
  }

  function deleteList(list: { readonly id: string; readonly name: string }): void {
    scheduleRemoval({ kind: 'list', id: list.id, name: list.name }, async () => {
      await deleteShoppingList(list.id);
      queryClient.setQueryData<ShoppingHome>(shoppingHomeQueryKey(userId), (home) =>
        home ? { ...home, lists: home.lists.filter((entry) => entry.id !== list.id) } : home,
      );
      queryClient.removeQueries({ queryKey: shoppingListQueryKey(userId, list.id) });
      await queryClient.invalidateQueries({ queryKey: shoppingHomeQueryKey(userId) });
    });
  }

  return { pendingRemovals, mutation, runCommand, deleteList };
}

function shoppingHomeQueryKey(userId: string) {
  return ['shopping', userId, 'home'] as const;
}

function shoppingListQueryKey(userId: string, listId: string) {
  return ['shopping', userId, 'list', listId] as const;
}
