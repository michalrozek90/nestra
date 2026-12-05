import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';

import { useShoppingUndo } from '../undo/shopping-undo-provider';
import {
  deleteShoppingList,
  deleteShoppingPreset,
  fetchShoppingLibrary,
  type ShoppingLibrary,
} from './library-api';

const shoppingLibraryRoot = 'shopping-library';

export function useShoppingLibrary(userId: string) {
  const queryClient = useQueryClient();
  const { pendingRemovals, scheduleRemoval } = useShoppingUndo();
  const queryKey = [shoppingLibraryRoot, userId] as const;

  useEffect(() => {
    queryClient.removeQueries({
      predicate: (query) =>
        query.queryKey[0] === shoppingLibraryRoot && query.queryKey[1] !== userId,
    });
  }, [queryClient, userId]);

  const libraryQuery = useQuery({
    queryKey,
    queryFn: ({ signal }) => fetchShoppingLibrary(signal),
    refetchOnWindowFocus: true,
  });

  async function commitDeletion(deleteEntity: () => Promise<void>): Promise<void> {
    await deleteEntity();
    await queryClient.invalidateQueries({ queryKey });
    await queryClient.invalidateQueries({
      predicate: (query) => query.queryKey[0] === 'shopping' && query.queryKey[1] === userId,
    });
  }

  function deleteList(list: ShoppingLibrary['lists'][number]): void {
    scheduleRemoval({ kind: 'list', id: list.id, name: list.name }, () =>
      commitDeletion(() => deleteShoppingList(list.id)),
    );
  }

  function deletePreset(preset: ShoppingLibrary['presets'][number]): void {
    scheduleRemoval({ kind: 'preset', id: preset.id, name: preset.name }, () =>
      commitDeletion(() => deleteShoppingPreset(preset.id)),
    );
  }

  return { libraryQuery, pendingRemovals, deleteList, deletePreset };
}
