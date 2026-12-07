import type { ShoppingList, ShoppingListSummaryList } from '@nestra/contracts';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';

import { useAuth } from '@/infrastructure/auth/auth-provider';
import { logger } from '@/infrastructure/logging/logger';
import type { ShoppingProductAddPlan } from '../plan-shopping-product-add';
import { rememberShoppingListSummary } from '../shopping-list-summary';
import { useShoppingUndo } from '../undo/shopping-undo-provider';
import {
  addShoppingListItem,
  addShoppingListItemEnsuringList,
  listShoppingLists,
  listShoppingProductSuggestions,
} from './shopping-api';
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

export function useShoppingListsQuery() {
  const userId = useShoppingUserId();
  useDropShoppingQueriesFromOtherAccounts(userId);

  return useQuery({
    queryKey: userId === null ? shoppingQueryKeys.signedOutLists : shoppingQueryKeys.lists(userId),
    queryFn: listShoppingLists,
    enabled: userId !== null,
    refetchOnWindowFocus: true,
  });
}

export function useShoppingProductSuggestionsQuery(query: string) {
  const userId = useShoppingUserId();
  useDropShoppingQueriesFromOtherAccounts(userId);

  return useQuery({
    queryKey:
      userId === null
        ? shoppingQueryKeys.signedOutSuggestions(query)
        : shoppingQueryKeys.suggestions(userId, query),
    queryFn: () => listShoppingProductSuggestions(query),
    enabled: userId !== null,
    refetchOnWindowFocus: true,
  });
}

export function useAddShoppingListItemMutation() {
  const queryClient = useQueryClient();
  const userId = useShoppingUserId();
  const { commitPendingRemovals } = useShoppingUndo();

  return useMutation({
    mutationFn: async (plan: ShoppingProductAddPlan): Promise<ShoppingList> => {
      await commitPendingRemovals();
      return addShoppingProduct(plan);
    },
    onSuccess: async (list) => {
      if (userId === null) {
        return;
      }

      queryClient.setQueryData<ShoppingListSummaryList>(shoppingQueryKeys.lists(userId), (lists) =>
        rememberShoppingListSummary(lists, list),
      );
      await queryClient.invalidateQueries({ queryKey: shoppingQueryKeys.account(userId) });
    },
    onError: async (error: unknown, plan) => {
      logger.error('Shopping-list product could not be added from suggestions', error, {
        operation:
          plan.kind === 'add-to-list' ? 'addShoppingListItem' : 'addShoppingListItemEnsuringList',
        ...(plan.kind === 'add-to-list' ? { listId: plan.listId } : {}),
      });

      if (userId === null) {
        return;
      }

      await queryClient.invalidateQueries({ queryKey: shoppingQueryKeys.account(userId) });
    },
  });
}

async function addShoppingProduct(plan: ShoppingProductAddPlan): Promise<ShoppingList> {
  if (plan.kind === 'add-to-list') {
    return addShoppingListItem(plan.listId, plan.item);
  }

  return addShoppingListItemEnsuringList({
    listName: plan.listName,
    item: plan.item,
  });
}
