export const shoppingQueryKeys = {
  account: (userId: string) => ['shopping', userId] as const,
  home: (userId: string) => ['shopping', userId, 'home'] as const,
  list: (userId: string, listId: string) => ['shopping', userId, 'list', listId] as const,
  lists: (userId: string) => ['shopping', userId, 'lists'] as const,
  presets: (userId: string) => ['shopping', userId, 'presets'] as const,
  preset: (userId: string, presetId: string) => ['shopping', userId, 'preset', presetId] as const,
  presetCatalog: (userId: string, presetId: string) =>
    ['shopping', userId, 'preset', presetId, 'catalog'] as const,
  suggestionsRoot: (userId: string) => ['shopping', userId, 'product-suggestions'] as const,
  suggestions: (userId: string, query: string) =>
    ['shopping', userId, 'product-suggestions', query] as const,
  signedOutPresets: ['shopping-signed-out', 'presets'] as const,
  signedOutLists: ['shopping-signed-out', 'lists'] as const,
  signedOutListDetail: ['shopping-signed-out', 'list-detail'] as const,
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
