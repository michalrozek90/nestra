import { SHOPPING_BUILT_IN_CATEGORY_LABELS } from '@nestra/contracts';

export const plShopping = {
  categories: SHOPPING_BUILT_IN_CATEGORY_LABELS.pl,
  title: 'Zakupy',
  description: 'Dodaj produkt z pamięci albo wpisz nowy.',
  addingToList: 'Dodawanie do listy {{listName}}',
  addProductLabel: 'Nazwa produktu',
  addProductPlaceholder: 'Na przykład jajka',
  addProductAction: 'Dodaj',
  suggestionsLabel: 'Podpowiedzi',
  suggestionAction: 'Dodaj {{productName}}',
  noRememberedProducts: 'Dodane produkty zostaną zapamiętane na później.',
  noMatches: 'Żaden zapamiętany produkt nie pasuje do tej nazwy.',
  noListDescription:
    'Utwórz listę zakupów, zanim dodasz produkt. Podpowiedzi nadal pokazują zapamiętane produkty.',
  loading: 'Wczytywanie podpowiedzi zakupowych',
  errors: {
    listNotFound: 'Ta lista zakupów nie jest już dostępna.',
    limitReached: 'Ta lista ma już 250 produktów.',
    quantityExceeded: 'Tego produktu nie można dodać powyżej 999.',
    validationFailed: 'Wpisz nazwę produktu o długości do 30 znaków.',
    serviceUnavailable: 'Zakupy są teraz niedostępne. Spróbuj ponownie.',
    unexpected: 'Nie udało się dodać produktu. Spróbuj ponownie.',
    suggestionsUnavailable: 'Podpowiedzi są teraz niedostępne. Spróbuj ponownie.',
  },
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
