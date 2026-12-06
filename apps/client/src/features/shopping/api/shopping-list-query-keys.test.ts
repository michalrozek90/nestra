import { QueryClient } from '@tanstack/react-query';
import { describe, expect, it } from 'vitest';

import { isShoppingQueryForOtherAccount, shoppingQueryKeys } from './shopping-query-keys';

const accountA = '11111111-1111-4111-8111-111111111111';
const accountB = '22222222-2222-4222-8222-222222222222';

describe('shopping list query account scope', () => {
  it('keeps each account on its own list keys', () => {
    expect(shoppingQueryKeys.lists(accountA)).not.toEqual(shoppingQueryKeys.lists(accountB));
    expect(shoppingQueryKeys.list(accountA, 'list')).not.toEqual(
      shoppingQueryKeys.list(accountB, 'list'),
    );
  });

  it('removes the previous account cache when the session changes and on sign-out', () => {
    const queryClient = new QueryClient();
    queryClient.setQueryData(shoppingQueryKeys.lists(accountA), [{ id: 'list-a' }]);
    queryClient.setQueryData(shoppingQueryKeys.list(accountA, 'list-a'), { id: 'list-a' });
    queryClient.setQueryData(shoppingQueryKeys.lists(accountB), [{ id: 'list-b' }]);

    forgetOtherShoppingAccounts(queryClient, accountB);

    expect(queryClient.getQueryData(shoppingQueryKeys.lists(accountA))).toBeUndefined();
    expect(queryClient.getQueryData(shoppingQueryKeys.list(accountA, 'list-a'))).toBeUndefined();
    expect(queryClient.getQueryData(shoppingQueryKeys.lists(accountB))).toEqual([{ id: 'list-b' }]);

    forgetOtherShoppingAccounts(queryClient, null);

    expect(queryClient.getQueryData(shoppingQueryKeys.lists(accountB))).toBeUndefined();
  });
});

function forgetOtherShoppingAccounts(queryClient: QueryClient, activeUserId: string | null): void {
  queryClient.removeQueries({
    predicate: (query) => isShoppingQueryForOtherAccount(query.queryKey, activeUserId),
  });
}
