import { SHOPPING_BUILT_IN_CATEGORY_LABELS } from '@nestra/contracts';

export const plShopping = {
  categories: SHOPPING_BUILT_IN_CATEGORY_LABELS.pl,
  undo: {
    action: 'Cofnij',
    dismiss: 'Zamknij',
    removed: {
      'list-item': 'Usunięto {{name}}',
      'preset-entry': 'Usunięto {{name}}',
      list: 'Usunięto listę „{{name}}”',
      preset: 'Usunięto szablon „{{name}}”',
    },
    removedRows_one: 'Usunięto {{count}} pozycję',
    removedRows_few: 'Usunięto {{count}} pozycje',
    removedRows_many: 'Usunięto {{count}} pozycji',
    removedRows_other: 'Usunięto {{count}} pozycji',
    commitError: 'Nie udało się zapisać niektórych usunięć.',
  },
} as const;
