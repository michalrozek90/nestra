import { SHOPPING_BUILT_IN_CATEGORY_LABELS } from '@nestra/contracts';

export const enShopping = {
  categories: SHOPPING_BUILT_IN_CATEGORY_LABELS.en,
  title: 'Shopping',
  description: 'Add a product from memory, or type a new one.',
  addingToList: 'Adding to {{listName}}',
  addProductLabel: 'Product name',
  addProductPlaceholder: 'For example, eggs',
  addProductAction: 'Add',
  suggestionsLabel: 'Suggestions',
  suggestionAction: 'Add {{productName}}',
  noRememberedProducts: 'Products you add are remembered for next time.',
  noMatches: 'No remembered products match that name.',
  noListDescription:
    'Create a shopping list before adding a product. Suggestions still show what you have remembered.',
  loading: 'Loading shopping suggestions',
  errors: {
    listNotFound: 'That shopping list is no longer available.',
    limitReached: 'This list already has 250 products.',
    quantityExceeded: 'That product cannot go above 999.',
    validationFailed: 'Enter a product name up to 30 characters.',
    serviceUnavailable: 'Shopping is unavailable right now. Try again.',
    unexpected: 'The product could not be added. Try again.',
    suggestionsUnavailable: 'Suggestions are unavailable right now. Try again.',
  },
  undo: {
    action: 'Undo',
    dismiss: 'Dismiss',
    removed: {
      'list-item': 'Removed {{name}}',
      'preset-entry': 'Removed {{name}}',
      list: 'Deleted list “{{name}}”',
      preset: 'Deleted preset “{{name}}”',
    },
    removedRows_one: 'Removed {{count}} item',
    removedRows_other: 'Removed {{count}} items',
    commitError: 'Some removals could not be saved.',
  },
} as const;
