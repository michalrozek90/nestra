export const shoppingQueryKeys = {
  account: (userId: string) => ['shopping', userId] as const,
  lists: (userId: string) => ['shopping', userId, 'lists'] as const,
  suggestionsRoot: (userId: string) => ['shopping', userId, 'product-suggestions'] as const,
  suggestions: (userId: string, query: string) =>
    ['shopping', userId, 'product-suggestions', query] as const,
  signedOutLists: ['shopping-signed-out', 'lists'] as const,
  signedOutSuggestions: (query: string) =>
    ['shopping-signed-out', 'product-suggestions', query] as const,
};

const SHOPPING_ACCOUNT_QUERY_ROOT = 'shopping';

export function isShoppingQueryForOtherAccount(
  queryKey: readonly unknown[],
  activeUserId: string | null,
): boolean {
  const accountId = queryKey[0] === SHOPPING_ACCOUNT_QUERY_ROOT ? queryKey[1] : undefined;
  return typeof accountId === 'string' && accountId !== activeUserId;
}
