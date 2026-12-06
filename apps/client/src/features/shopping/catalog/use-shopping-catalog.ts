import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useRef } from 'react';

import { logger } from '@/infrastructure/logging/logger';

import {
  fetchShoppingCatalog,
  saveShoppingCatalog,
  type CatalogChange,
  type CatalogCommand,
  type CatalogSnapshot,
} from './catalog-api';
import { applyCatalogChange } from './catalog-state';

export function useShoppingCatalog(userId: string) {
  const queryClient = useQueryClient();
  const queryKey = ['shopping', userId, 'catalog'] as const;
  const isSaving = useRef(false);
  const catalogQuery = useQuery({
    queryKey,
    queryFn: ({ signal }) => fetchShoppingCatalog(signal),
    refetchOnWindowFocus: true,
  });
  const mutation = useMutation({
    mutationFn: saveShoppingCatalog,
    networkMode: 'always',
    onSuccess: (change) => {
      queryClient.setQueryData<CatalogSnapshot>(queryKey, (snapshot) =>
        snapshot ? applyCatalogChange(snapshot, change) : snapshot,
      );
    },
    onError: (error: unknown, command) => {
      logger.error('Shopping catalog could not be saved', error, { operation: command.kind });
    },
    onSettled: async () => {
      await queryClient.invalidateQueries({
        predicate: (query) => query.queryKey[0] === 'shopping' && query.queryKey[1] === userId,
      });
    },
  });

  useEffect(() => {
    queryClient.removeQueries({
      predicate: (query) => query.queryKey[0] === 'shopping' && query.queryKey[1] !== userId,
    });
  }, [queryClient, userId]);

  async function runCommand(command: CatalogCommand): Promise<CatalogChange | null> {
    if (isSaving.current) {
      return null;
    }

    isSaving.current = true;
    try {
      return await mutation.mutateAsync(command);
    } catch {
      return null;
    } finally {
      isSaving.current = false;
    }
  }

  return { catalogQuery, mutation, runCommand };
}
