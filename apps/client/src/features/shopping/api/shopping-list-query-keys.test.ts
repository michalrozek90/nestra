import { QueryClient } from '@tanstack/react-query';
import { describe, expect, it } from 'vitest';

import {
  isShoppingListQueryForOtherAccount,
  shoppingListQueryKeys,
} from './shopping-list-query-keys';

const accountA = '11111111-1111-4111-8111-111111111111';
const accountB = '22222222-2222-4222-8222-222222222222';

describe('shopping list query account scope', () => {
  it('keeps each account on its own list keys', () => {
    expect(shoppingListQueryKeys.summaries(accountA)).not.toEqual(
      shoppingListQueryKeys.summaries(accountB),
    );
    expect(shoppingListQueryKeys.detail(accountA, 'list')).not.toEqual(
      shoppingListQueryKeys.detail(accountB, 'list'),
    );
  });

  it('removes the previous account cache when the session changes and on sign-out', () => {
    const queryClient = new QueryClient();
    queryClient.setQueryData(shoppingListQueryKeys.summaries(accountA), [{ id: 'list-a' }]);
    queryClient.setQueryData(shoppingListQueryKeys.detail(accountA, 'list-a'), { id: 'list-a' });
    queryClient.setQueryData(shoppingListQueryKeys.summaries(accountB), [{ id: 'list-b' }]);

    forgetOtherShoppingListAccounts(queryClient, accountB);

    expect(queryClient.getQueryData(shoppingListQueryKeys.summaries(accountA))).toBeUndefined();
    expect(
      queryClient.getQueryData(shoppingListQueryKeys.detail(accountA, 'list-a')),
    ).toBeUndefined();
    expect(queryClient.getQueryData(shoppingListQueryKeys.summaries(accountB))).toEqual([
      { id: 'list-b' },
    ]);

    forgetOtherShoppingListAccounts(queryClient, null);

    expect(queryClient.getQueryData(shoppingListQueryKeys.summaries(accountB))).toBeUndefined();
  });
});

function forgetOtherShoppingListAccounts(
  queryClient: QueryClient,
  activeUserId: string | null,
): void {
  queryClient.removeQueries({
    predicate: (query) => isShoppingListQueryForOtherAccount(query.queryKey, activeUserId),
  });
}
