import { SHOPPING_BUILT_IN_CATEGORY_LABELS } from '@nestra/contracts';

export const enShopping = {
  categories: SHOPPING_BUILT_IN_CATEGORY_LABELS.en,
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
