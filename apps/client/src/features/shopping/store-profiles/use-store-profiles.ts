import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useRef } from 'react';

import { logger } from '@/infrastructure/logging/logger';

import {
  fetchStoreProfiles,
  saveStoreProfile,
  type StoreProfileChange,
  type StoreProfileCommand,
  type StoreProfilesSnapshot,
} from './store-profiles-api';

export function useStoreProfiles(userId: string) {
  const queryClient = useQueryClient();
  const queryKey = ['shopping', userId, 'store-profiles'] as const;
  const isSaving = useRef(false);
  const profilesQuery = useQuery({
    queryKey,
    queryFn: ({ signal }) => fetchStoreProfiles(signal),
    refetchOnWindowFocus: true,
  });
  const mutation = useMutation({
    mutationFn: saveStoreProfile,
    networkMode: 'always',
    onSuccess: (change) => {
      queryClient.setQueryData<StoreProfilesSnapshot>(queryKey, (snapshot) =>
        snapshot
          ? { ...snapshot, collection: applyProfileChange(snapshot.collection, change) }
          : snapshot,
      );
    },
    onError: (error, command) => {
      logger.error('Shopping store profile could not be saved', error, { operation: command.kind });
    },
    onSettled: async () => {
      await queryClient.invalidateQueries({ queryKey });
    },
  });

  async function runCommand(command: StoreProfileCommand): Promise<StoreProfileChange | null> {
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

  return { profilesQuery, mutation, runCommand };
}

function applyProfileChange(
  collection: StoreProfilesSnapshot['collection'],
  change: StoreProfileChange,
): StoreProfilesSnapshot['collection'] {
  switch (change.kind) {
    case 'saved':
      return {
        ...collection,
        profiles: collection.profiles.some(({ id }) => id === change.profile.id)
          ? collection.profiles.map((profile) =>
              profile.id === change.profile.id ? change.profile : profile,
            )
          : [...collection.profiles, change.profile],
      };
    case 'selected':
      return { ...collection, lastSelectedProfileId: change.profileId };
    case 'deleted':
      return {
        profiles: collection.profiles.filter(({ id }) => id !== change.profileId),
        lastSelectedProfileId:
          collection.lastSelectedProfileId === change.profileId
            ? null
            : collection.lastSelectedProfileId,
      };
  }
}
