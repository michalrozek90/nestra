export const shoppingQueryKeys = {
  lists: ['shopping', 'lists'] as const,
  suggestionsRoot: ['shopping', 'product-suggestions'] as const,
  suggestions: (query: string) => ['shopping', 'product-suggestions', query] as const,
};
