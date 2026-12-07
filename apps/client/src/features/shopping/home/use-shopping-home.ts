import type { ShoppingList, ShoppingListSummaryList } from '@nestra/contracts';
import { useMutation, useQuery, useQueryClient, type QueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';

import { logger } from '@/infrastructure/logging/logger';

import { isShoppingQueryForOtherAccount, shoppingQueryKeys } from '../api/shopping-query-keys';
import { rememberShoppingListSummary } from '../shopping-list-summary';
import { useShoppingUndo } from '../undo/shopping-undo-provider';
import {
  deleteShoppingList,
  deleteShoppingPreset,
  fetchShoppingHome,
  fetchShoppingList,
  saveShoppingList,
  type ShoppingHome,
  type ShoppingListCommand,
} from './shopping-home-api';
import { isShoppingListId } from './shopping-home-state';

function rememberSavedShoppingList(queryClient: QueryClient, userId: string, list: ShoppingList) {
  queryClient.setQueryData(shoppingQueryKeys.list(userId, list.id), list);
  queryClient.setQueryData<ShoppingListSummaryList>(shoppingQueryKeys.lists(userId), (lists) =>
    rememberShoppingListSummary(lists, list),
  );
  queryClient.setQueryData<ShoppingHome>(shoppingQueryKeys.home(userId), (home) =>
    home ? { ...home, lists: rememberShoppingListSummary(home.lists, list) } : home,
  );
}

export function useShoppingHome(userId: string) {
  const actions = useShoppingListActions(userId);
  const homeQuery = useQuery({
    queryKey: shoppingQueryKeys.home(userId),
    queryFn: ({ signal }) => fetchShoppingHome(signal),
    refetchOnWindowFocus: true,
  });

  return { homeQuery, ...actions };
}

export function useShoppingList(userId: string, listId: string) {
  const actions = useShoppingListActions(userId);
  const isListIdValid = isShoppingListId(listId);
  const listQuery = useQuery({
    queryKey: shoppingQueryKeys.list(userId, listId),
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
      rememberSavedShoppingList(queryClient, userId, list);
    },
    onError: (error, command) => {
      logger.error('Shopping list could not be saved', error, { operation: command.kind });
    },
    onSettled: async (_list, _error, command) => {
      await queryClient.invalidateQueries({ queryKey: shoppingQueryKeys.account(userId) });
      if (command.kind === 'rename') {
        await queryClient.invalidateQueries({
          queryKey: shoppingQueryKeys.list(userId, command.listId),
        });
      }
      if (command.kind === 'create' || command.kind === 'createFromPreset') {
        await queryClient.invalidateQueries({ queryKey: shoppingQueryKeys.home(userId) });
      }
    },
  });

  useEffect(() => {
    queryClient.removeQueries({
      predicate: (query) => isShoppingQueryForOtherAccount(query.queryKey, userId),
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
      queryClient.setQueryData<ShoppingHome>(shoppingQueryKeys.home(userId), (home) =>
        home ? { ...home, lists: home.lists.filter((entry) => entry.id !== list.id) } : home,
      );
      queryClient.removeQueries({ queryKey: shoppingQueryKeys.list(userId, list.id) });
      await queryClient.invalidateQueries({ queryKey: shoppingQueryKeys.account(userId) });
    });
  }

  function deletePreset(preset: { readonly id: string; readonly name: string }): void {
    scheduleRemoval({ kind: 'preset', id: preset.id, name: preset.name }, async () => {
      await deleteShoppingPreset(preset.id);
      queryClient.setQueryData<ShoppingHome>(shoppingQueryKeys.home(userId), (home) =>
        home ? { ...home, presets: home.presets.filter((entry) => entry.id !== preset.id) } : home,
      );
      await queryClient.invalidateQueries({ queryKey: shoppingQueryKeys.account(userId) });
    });
  }

  return { pendingRemovals, mutation, runCommand, deleteList, deletePreset };
}

export function useCreateShoppingListFromPreset(userId: string) {
  const queryClient = useQueryClient();
  const { commitPendingRemovals } = useShoppingUndo();

  return useMutation({
    mutationFn: async (input: { readonly presetId: string; readonly name: string }) => {
      await commitPendingRemovals();
      return saveShoppingList({
        kind: 'createFromPreset',
        presetId: input.presetId,
        name: input.name,
      });
    },
    onSuccess: (list) => {
      rememberSavedShoppingList(queryClient, userId, list);
    },
    onError: (error: unknown, input) => {
      logger.error('Shopping list could not be started from a preset', error, {
        operation: 'createListFromPreset',
        presetId: input.presetId,
      });
    },
    onSettled: async () => {
      await queryClient.invalidateQueries({ queryKey: shoppingQueryKeys.account(userId) });
      await queryClient.invalidateQueries({ queryKey: shoppingQueryKeys.home(userId) });
    },
  });
}
