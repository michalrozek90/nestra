import type {
  AddShoppingListItem,
  ShoppingPreset,
  ShoppingPresetEntry,
  UpdateShoppingPreset,
} from '@nestra/contracts';
import { useMutation, useQuery, useQueryClient, type QueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';
import { z } from 'zod';

import { logger } from '@/infrastructure/logging/logger';

import { shoppingQueryKeys } from '../api/shopping-query-keys';
import {
  fetchStoreProfiles,
  type StoreProfilesSnapshot,
} from '../store-profiles/store-profiles-api';
import type { ShoppingRemoval } from '../undo/shopping-undo-queue';
import { useShoppingUndo } from '../undo/shopping-undo-provider';
import {
  presetEntriesAfterAdd,
  presetEntriesAfterProductChange,
  presetEntriesAfterQuantityChange,
  presetEntriesAfterRemove,
} from './preset-entries';
import {
  createShoppingPreset,
  createShoppingPresetFromList,
  deleteShoppingPreset,
  fetchShoppingPreset,
  replaceShoppingPresetEntries,
  updateShoppingPreset,
} from './preset-api';
import { rememberShoppingProductForPreset } from './remember-preset-product';

type ShoppingPresetCatalogSnapshot = {
  readonly preset: ShoppingPreset;
  readonly profiles: StoreProfilesSnapshot;
};

function readCachedShoppingPreset(
  queryClient: QueryClient,
  userId: string,
  presetId: string,
): ShoppingPreset | undefined {
  const cachedPreset = queryClient.getQueryData<ShoppingPreset>(
    shoppingQueryKeys.preset(userId, presetId),
  );

  if (cachedPreset !== undefined) {
    return cachedPreset;
  }

  return queryClient.getQueryData<ShoppingPresetCatalogSnapshot>(
    shoppingQueryKeys.presetCatalog(userId, presetId),
  )?.preset;
}

function writeCachedShoppingPreset(
  queryClient: QueryClient,
  userId: string,
  presetId: string,
  preset: ShoppingPreset,
): void {
  queryClient.setQueryData(shoppingQueryKeys.preset(userId, presetId), preset);
  queryClient.setQueryData(
    shoppingQueryKeys.presetCatalog(userId, presetId),
    (current: ShoppingPresetCatalogSnapshot | undefined) =>
      current === undefined ? current : { ...current, preset },
  );
}

export function isShoppingPresetId(presetId: string): boolean {
  return z.uuid().safeParse(presetId).success;
}

export function useShoppingPresetQuery(userId: string, presetId: string) {
  const isPresetIdValid = isShoppingPresetId(presetId);

  return useQuery({
    queryKey: shoppingQueryKeys.preset(userId, presetId),
    queryFn: ({ signal }) => fetchShoppingPreset(presetId, signal),
    enabled: isPresetIdValid,
    refetchOnWindowFocus: true,
  });
}

export function useShoppingPresetCatalogQuery(userId: string, presetId: string) {
  const isPresetIdValid = isShoppingPresetId(presetId);
  const queryKey = shoppingQueryKeys.presetCatalog(userId, presetId);
  const queryClient = useQueryClient();

  useEffect(() => {
    queryClient.removeQueries({
      predicate: (query) => {
        const key = query.queryKey;

        return (
          key[0] === 'shopping' && key[3] === 'preset' && key[5] === 'catalog' && key[1] !== userId
        );
      },
    });
  }, [queryClient, userId]);

  const catalogQuery = useQuery({
    queryKey,
    enabled: isPresetIdValid,
    queryFn: async ({ signal }) => {
      const [preset, profiles] = await Promise.all([
        fetchShoppingPreset(presetId, signal),
        fetchStoreProfiles(signal),
      ]);

      return { preset, profiles };
    },
    refetchOnWindowFocus: true,
  });

  useEffect(() => {
    const preset = catalogQuery.data?.preset;

    if (preset === undefined) {
      return;
    }

    queryClient.setQueryData(shoppingQueryKeys.preset(userId, presetId), preset);
  }, [catalogQuery.data, presetId, queryClient, userId]);

  return catalogQuery;
}

export function useUpdateShoppingPresetMutation(userId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: { readonly presetId: string; readonly patch: UpdateShoppingPreset }) =>
      updateShoppingPreset(input.presetId, input.patch),
    onSuccess: async (preset: ShoppingPreset) => {
      writeCachedShoppingPreset(queryClient, userId, preset.id, preset);
      await queryClient.invalidateQueries({ queryKey: shoppingQueryKeys.account(userId) });
    },
    onError: (error: unknown, input) => {
      logger.error('Shopping preset could not be updated', error, {
        operation: 'updateShoppingPreset',
        presetId: input.presetId,
      });
    },
  });
}

export function useReplaceShoppingPresetEntriesMutation(userId: string) {
  const queryClient = useQueryClient();
  const { commitPendingRemovals } = useShoppingUndo();

  return useMutation({
    mutationFn: async (input: {
      readonly presetId: string;
      readonly entries: ReturnType<typeof presetEntriesAfterRemove>;
    }) => {
      await commitPendingRemovals();
      return replaceShoppingPresetEntries(input.presetId, { entries: input.entries });
    },
    onSuccess: async (preset: ShoppingPreset) => {
      writeCachedShoppingPreset(queryClient, userId, preset.id, preset);
      await queryClient.invalidateQueries({ queryKey: shoppingQueryKeys.account(userId) });
    },
    onError: (error: unknown, input) => {
      logger.error('Shopping preset entries could not be saved', error, {
        operation: 'replaceShoppingPresetEntries',
        presetId: input.presetId,
      });
    },
  });
}

export function useAddShoppingPresetProductMutation(userId: string, presetId: string) {
  const queryClient = useQueryClient();
  const replaceMutation = useReplaceShoppingPresetEntriesMutation(userId);

  return useMutation({
    mutationFn: async (item: AddShoppingListItem) => {
      const preset = readCachedShoppingPreset(queryClient, userId, presetId);

      if (preset === undefined) {
        throw new Error('The shopping preset is not loaded.');
      }

      const productId = await rememberShoppingProductForPreset(item);
      const quantity = item.quantity ?? 1;
      const entries = presetEntriesAfterAdd(preset.entries, productId, quantity);

      return replaceMutation.mutateAsync({ presetId, entries });
    },
  });
}

export function useShoppingPresetEntryEditor(userId: string, presetId: string) {
  const queryClient = useQueryClient();
  const replaceMutation = useReplaceShoppingPresetEntriesMutation(userId);

  return useMutation({
    mutationFn: async (input: {
      readonly entryId: string;
      readonly name: string;
      readonly quantity: number;
    }) => {
      const preset = readCachedShoppingPreset(queryClient, userId, presetId);

      if (preset === undefined) {
        throw new Error('The shopping preset is not loaded.');
      }

      const productId = await rememberShoppingProductForPreset({ name: input.name });
      const entries = presetEntriesAfterProductChange(
        preset.entries,
        input.entryId,
        productId,
        input.quantity,
      );

      return replaceMutation.mutateAsync({ presetId, entries });
    },
  });
}

export function useShoppingPresetQuantityMutation(userId: string, presetId: string) {
  const queryClient = useQueryClient();
  const replaceMutation = useReplaceShoppingPresetEntriesMutation(userId);

  return {
    replaceMutation,
    changeQuantity(entryId: string, quantity: number) {
      const preset = readCachedShoppingPreset(queryClient, userId, presetId);

      if (preset === undefined || replaceMutation.isPending) {
        return;
      }

      const entries = presetEntriesAfterQuantityChange(preset.entries, entryId, quantity);
      replaceMutation.mutate({ presetId, entries });
    },
  };
}

export function useShoppingPresetEntryRemoval(userId: string, presetId: string) {
  const queryClient = useQueryClient();
  const { pendingRemovals, scheduleRemoval } = useShoppingUndo();

  function removeEntry(entry: { readonly id: string; readonly name: string }): void {
    scheduleRemoval(
      { kind: 'preset-entry', containerId: presetId, id: entry.id, name: entry.name },
      async () => {
        const preset =
          readCachedShoppingPreset(queryClient, userId, presetId) ??
          (await fetchShoppingPreset(presetId, new AbortController().signal));
        const entries = presetEntriesAfterRemove(preset.entries, entry.id);
        const updated = await replaceShoppingPresetEntries(presetId, { entries });

        writeCachedShoppingPreset(queryClient, userId, presetId, updated);
        await queryClient.invalidateQueries({ queryKey: shoppingQueryKeys.account(userId) });
      },
    );
  }

  return { pendingRemovals, removeEntry };
}

export function useShoppingPresetHomeMutations(userId: string) {
  const queryClient = useQueryClient();
  const { scheduleRemoval } = useShoppingUndo();

  const savePresetMutation = useMutation({
    mutationFn: (input: { readonly name: string }) => createShoppingPreset({ name: input.name }),
    onSuccess: async (preset) => {
      queryClient.setQueryData(shoppingQueryKeys.preset(userId, preset.id), preset);
      await queryClient.invalidateQueries({ queryKey: shoppingQueryKeys.account(userId) });
    },
    onError: (error: unknown) => {
      logger.error('Shopping preset could not be saved', error, {
        operation: 'createShoppingPreset',
      });
    },
  });

  const renamePresetMutation = useMutation({
    mutationFn: (input: { readonly presetId: string; readonly name: string }) =>
      updateShoppingPreset(input.presetId, { name: input.name }),
    onSuccess: async (preset) => {
      writeCachedShoppingPreset(queryClient, userId, preset.id, preset);
      await queryClient.invalidateQueries({ queryKey: shoppingQueryKeys.account(userId) });
    },
    onError: (error: unknown, input) => {
      logger.error('Shopping preset could not be renamed', error, {
        operation: 'updateShoppingPreset',
        presetId: input.presetId,
      });
    },
  });

  function deletePreset(preset: { readonly id: string; readonly name: string }): void {
    scheduleRemoval({ kind: 'preset', id: preset.id, name: preset.name }, async () => {
      await deleteShoppingPreset(preset.id);
      queryClient.removeQueries({ queryKey: shoppingQueryKeys.preset(userId, preset.id) });
      queryClient.removeQueries({ queryKey: shoppingQueryKeys.presetCatalog(userId, preset.id) });
      await queryClient.invalidateQueries({ queryKey: shoppingQueryKeys.account(userId) });
    });
  }

  return {
    savePresetMutation,
    renamePresetMutation,
    deletePreset,
  };
}

export function useSaveShoppingListAsPresetMutation(userId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: { readonly listId: string; readonly name: string }) =>
      createShoppingPresetFromList({ listId: input.listId, name: input.name }),
    onSuccess: async (preset) => {
      queryClient.setQueryData(shoppingQueryKeys.preset(userId, preset.id), preset);
      await queryClient.invalidateQueries({ queryKey: shoppingQueryKeys.account(userId) });
    },
    onError: (error: unknown, input) => {
      logger.error('Shopping list could not be saved as a preset', error, {
        operation: 'createShoppingPresetFromList',
        listId: input.listId,
      });
    },
  });
}

export function visiblePresetEntries(
  entries: readonly ShoppingPresetEntry[],
  presetId: string,
  pendingRemovals: readonly ShoppingRemoval[],
): readonly ShoppingPresetEntry[] {
  const pendingIds = new Set(
    pendingRemovals
      .filter((removal) => removal.kind === 'preset-entry' && removal.containerId === presetId)
      .map((removal) => removal.id),
  );

  return entries.filter((entry) => !pendingIds.has(entry.id));
}
