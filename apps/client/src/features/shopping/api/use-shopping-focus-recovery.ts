import { useQueryClient } from '@tanstack/react-query';
import { useFocusEffect } from 'expo-router';
import { useCallback } from 'react';

import { refetchFailedActiveShoppingQueries } from './shopping-focus-recovery';

export function useShoppingFocusRecovery(userId: string): void {
  const queryClient = useQueryClient();

  useFocusEffect(
    useCallback(() => {
      void refetchFailedActiveShoppingQueries(queryClient, userId);
    }, [queryClient, userId]),
  );
}
