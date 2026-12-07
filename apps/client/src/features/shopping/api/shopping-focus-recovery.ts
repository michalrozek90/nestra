import type { QueryClient } from '@tanstack/react-query';

import { shoppingQueryKeys } from './shopping-query-keys';

export async function refetchFailedActiveShoppingQueries(
  queryClient: QueryClient,
  userId: string,
): Promise<void> {
  await queryClient.refetchQueries({
    queryKey: shoppingQueryKeys.account(userId),
    type: 'active',
    predicate: (query) => query.state.status === 'error' && query.state.fetchStatus === 'idle',
  });
}
