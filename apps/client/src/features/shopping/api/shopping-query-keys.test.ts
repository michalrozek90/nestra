import { QueryClient } from '@tanstack/react-query';
import { describe, expect, it } from 'vitest';

import { isShoppingQueryForOtherAccount, shoppingQueryKeys } from './shopping-query-keys';

const accountA = '11111111-1111-4111-8111-111111111111';
const accountB = '22222222-2222-4222-8222-222222222222';

describe('shopping query account scope', () => {
  it('keeps each account on its own list and suggestion keys', () => {
    expect(shoppingQueryKeys.lists(accountA)).not.toEqual(shoppingQueryKeys.lists(accountB));
    expect(shoppingQueryKeys.suggestions(accountA, 'milk')).not.toEqual(
      shoppingQueryKeys.suggestions(accountB, 'milk'),
    );
    expect(shoppingQueryKeys.account(accountA)).toEqual(['shopping', accountA]);
  });

  it('drops another account cache when mounted shopping queries observe a different user', () => {
    const queryClient = new QueryClient();
    queryClient.setQueryData(shoppingQueryKeys.lists(accountA), [{ id: 'list-a' }]);
    queryClient.setQueryData(shoppingQueryKeys.suggestions(accountA, ''), [{ id: 'product-a' }]);
    queryClient.setQueryData(shoppingQueryKeys.lists(accountB), [{ id: 'list-b' }]);
    queryClient.setQueryData(shoppingQueryKeys.signedOutLists, [{ id: 'stale-signed-out' }]);

    forgetOtherShoppingAccounts(queryClient, accountB);

    expect(queryClient.getQueryData(shoppingQueryKeys.lists(accountA))).toBeUndefined();
    expect(queryClient.getQueryData(shoppingQueryKeys.suggestions(accountA, ''))).toBeUndefined();
    expect(queryClient.getQueryData(shoppingQueryKeys.lists(accountB))).toEqual([{ id: 'list-b' }]);
    expect(queryClient.getQueryData(shoppingQueryKeys.signedOutLists)).toEqual([
      { id: 'stale-signed-out' },
    ]);

    forgetOtherShoppingAccounts(queryClient, null);

    expect(queryClient.getQueryData(shoppingQueryKeys.lists(accountB))).toBeUndefined();
  });
});

function forgetOtherShoppingAccounts(queryClient: QueryClient, activeUserId: string | null): void {
  queryClient.removeQueries({
    predicate: (query) => isShoppingQueryForOtherAccount(query.queryKey, activeUserId),
  });
}
