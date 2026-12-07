import { QueryClient, QueryObserver } from '@tanstack/react-query';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { refetchFailedActiveShoppingQueries } from './shopping-focus-recovery';
import { shoppingQueryKeys } from './shopping-query-keys';

const activeUserId = '11111111-1111-4111-8111-111111111111';
const otherUserId = '22222222-2222-4222-8222-222222222222';

const observers: Array<QueryObserver<readonly string[]>> = [];
const unsubscribeObservers: Array<() => void> = [];

afterEach(() => {
  unsubscribeObservers.splice(0).forEach((unsubscribe) => unsubscribe());
  observers.splice(0).forEach((observer) => observer.destroy());
});

describe('shopping focus recovery', () => {
  it('refetches only failed active queries for the focused account', async () => {
    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });
    let activeQueryShouldFail = true;
    let otherAccountQueryShouldFail = true;
    const activeQuery = vi.fn(async () => {
      if (activeQueryShouldFail) {
        throw new Error('Temporary network failure');
      }

      return ['active-list'];
    });
    const successfulQuery = vi.fn(async () => ['suggestion']);
    const otherAccountQuery = vi.fn(async () => {
      if (otherAccountQueryShouldFail) {
        throw new Error('Other account failure');
      }

      return ['other-list'];
    });

    const activeObserver = observeQuery(
      queryClient,
      shoppingQueryKeys.lists(activeUserId),
      activeQuery,
    );
    const successfulObserver = observeQuery(
      queryClient,
      shoppingQueryKeys.suggestions(activeUserId, ''),
      successfulQuery,
    );
    const otherAccountObserver = observeQuery(
      queryClient,
      shoppingQueryKeys.lists(otherUserId),
      otherAccountQuery,
    );

    await vi.waitFor(() => {
      expect(activeObserver.getCurrentResult().isError).toBe(true);
      expect(successfulObserver.getCurrentResult().isSuccess).toBe(true);
      expect(otherAccountObserver.getCurrentResult().isError).toBe(true);
    });

    activeQueryShouldFail = false;
    otherAccountQueryShouldFail = false;
    await refetchFailedActiveShoppingQueries(queryClient, activeUserId);

    expect(activeObserver.getCurrentResult().data).toEqual(['active-list']);
    expect(activeQuery).toHaveBeenCalledTimes(2);
    expect(successfulQuery).toHaveBeenCalledTimes(1);
    expect(otherAccountQuery).toHaveBeenCalledTimes(1);
  });
});

function observeQuery(
  queryClient: QueryClient,
  queryKey: readonly unknown[],
  queryFn: () => Promise<readonly string[]>,
): QueryObserver<readonly string[]> {
  const observer = new QueryObserver(queryClient, { queryKey, queryFn, retry: false });
  observers.push(observer);
  unsubscribeObservers.push(observer.subscribe(() => undefined));
  return observer;
}
