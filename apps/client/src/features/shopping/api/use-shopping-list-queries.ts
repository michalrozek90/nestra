import type { ShoppingList, ShoppingListItem, UpdateShoppingListItem } from '@nestra/contracts';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';

import { useAuth } from '@/infrastructure/auth/auth-provider';
import { logger } from '@/infrastructure/logging/logger';

import { useShoppingUndo } from '../undo/shopping-undo-provider';
import {
  applyShoppingListPreset,
  getShoppingList,
  listShoppingListSummaries,
  listShoppingPresetSummaries,
  removeShoppingListItem,
  updateShoppingListItem,
} from './shopping-list-api';
import { isShoppingQueryForOtherAccount, shoppingQueryKeys } from './shopping-query-keys';

function useShoppingUserId(): string | null {
  const { user } = useAuth();
  return user?.id ?? null;
}

function useDropShoppingQueriesFromOtherAccounts(userId: string | null): void {
  const queryClient = useQueryClient();

  useEffect(() => {
    queryClient.removeQueries({
      predicate: (query) => isShoppingQueryForOtherAccount(query.queryKey, userId),
    });
  }, [queryClient, userId]);
}

export function useShoppingListSummariesQuery() {
  const userId = useShoppingUserId();
  useDropShoppingQueriesFromOtherAccounts(userId);

  return useQuery({
    queryKey: userId === null ? shoppingQueryKeys.signedOutLists : shoppingQueryKeys.lists(userId),
    queryFn: listShoppingListSummaries,
    enabled: userId !== null,
    refetchOnWindowFocus: true,
  });
}

export function useShoppingListQuery(listId: string | null) {
  const userId = useShoppingUserId();
  useDropShoppingQueriesFromOtherAccounts(userId);

  return useQuery({
    queryKey:
      userId === null || listId === null
        ? shoppingQueryKeys.signedOutListDetail
        : shoppingQueryKeys.list(userId, listId),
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

export function useShoppingPresetSummariesQuery(enabled: boolean) {
  const userId = useShoppingUserId();
  useDropShoppingQueriesFromOtherAccounts(userId);

  return useQuery({
    queryKey:
      userId === null ? shoppingQueryKeys.signedOutPresets : shoppingQueryKeys.presets(userId),
    queryFn: listShoppingPresetSummaries,
    enabled: userId !== null && enabled,
    refetchOnWindowFocus: true,
  });
}

export function useUpdateShoppingListItemMutation() {
  const queryClient = useQueryClient();
  const userId = useShoppingUserId();

  return useMutation({
    mutationFn: (input: {
      readonly listId: string;
      readonly itemId: string;
      readonly item: UpdateShoppingListItem;
    }) => updateShoppingListItem(input.listId, input.itemId, input.item),
    onSuccess: async (list: ShoppingList) => {
      if (userId === null) {
        return;
      }

      queryClient.setQueryData(shoppingQueryKeys.list(userId, list.id), list);
      await queryClient.invalidateQueries({ queryKey: shoppingQueryKeys.account(userId) });
    },
    onError: async (error: unknown, input) => {
      logger.error('Shopping-list product could not be updated', error, {
        operation: 'updateShoppingListItem',
        listId: input.listId,
        itemId: input.itemId,
      });

      if (userId === null) {
        return;
      }

      await queryClient.invalidateQueries({
        queryKey: shoppingQueryKeys.list(userId, input.listId),
      });
    },
  });
}

export function useShoppingListItemRowActions() {
  const queryClient = useQueryClient();
  const userId = useShoppingUserId();
  const { pendingRemovals, scheduleRemoval } = useShoppingUndo();

  function purchaseItem(listId: string, item: ShoppingListItem): void {
    scheduleRemoval(
      {
        kind: 'list-item',
        containerId: listId,
        id: item.id,
        name: item.name,
        intent: 'purchase',
      },
      async () => {
        await removeShoppingListItem(listId, item.id);

        if (userId === null) {
          return;
        }

        queryClient.setQueryData<ShoppingList>(shoppingQueryKeys.list(userId, listId), (list) =>
          list
            ? { ...list, items: list.items.filter((currentItem) => currentItem.id !== item.id) }
            : list,
        );
        await queryClient.invalidateQueries({ queryKey: shoppingQueryKeys.account(userId) });
      },
    );
  }

  function removeItemForEdit(listId: string, item: ShoppingListItem): void {
    scheduleRemoval(
      {
        kind: 'list-item',
        containerId: listId,
        id: item.id,
        name: item.name,
        intent: 'remove',
      },
      async () => {
        await removeShoppingListItem(listId, item.id);

        if (userId === null) {
          return;
        }

        queryClient.setQueryData<ShoppingList>(shoppingQueryKeys.list(userId, listId), (list) =>
          list
            ? { ...list, items: list.items.filter((currentItem) => currentItem.id !== item.id) }
            : list,
        );
        await queryClient.invalidateQueries({ queryKey: shoppingQueryKeys.account(userId) });
      },
    );
  }

  return { pendingRemovals, purchaseItem, removeItemForEdit };
}

export function useApplyShoppingListPresetMutation() {
  const queryClient = useQueryClient();
  const userId = useShoppingUserId();
  const { commitPendingRemovals } = useShoppingUndo();

  return useMutation({
    mutationFn: async (input: { readonly listId: string; readonly presetId: string }) => {
      await commitPendingRemovals();
      return applyShoppingListPreset(input.listId, input.presetId);
    },
    onSuccess: async (list: ShoppingList) => {
      if (userId === null) {
        return;
      }

      queryClient.setQueryData(shoppingQueryKeys.list(userId, list.id), list);
      await queryClient.invalidateQueries({ queryKey: shoppingQueryKeys.account(userId) });
    },
    onError: (error: unknown, input) => {
      logger.error('Shopping preset could not be applied to a list', error, {
        operation: 'applyShoppingListPreset',
        listId: input.listId,
        presetId: input.presetId,
      });
    },
  });
}
