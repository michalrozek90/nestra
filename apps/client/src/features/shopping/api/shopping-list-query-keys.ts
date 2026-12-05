export const shoppingListQueryKeys = {
  account: (userId: string) => ['shopping-lists', userId] as const,
  summaries: (userId: string) => ['shopping-lists', userId, 'summaries'] as const,
  detail: (userId: string, listId: string) => ['shopping-lists', userId, 'detail', listId] as const,
  signedOutSummaries: ['shopping-lists-signed-out', 'summaries'] as const,
  signedOutDetail: ['shopping-lists-signed-out', 'detail'] as const,
};

const SHOPPING_LIST_QUERY_ROOT = 'shopping-lists';

export function isShoppingListQueryForOtherAccount(
  queryKey: readonly unknown[],
  activeUserId: string | null,
): boolean {
  const accountId = queryKey[0] === SHOPPING_LIST_QUERY_ROOT ? queryKey[1] : undefined;
  return typeof accountId === 'string' && accountId !== activeUserId;
}
