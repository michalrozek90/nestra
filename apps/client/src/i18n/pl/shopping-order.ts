export const plShoppingOrder = {
  title: 'Kolejność listy',
  description: 'Wybierz kolejność sklepu albo ułóż tę listę samodzielnie.',
  back: 'Wróć do zakupów',
  mode: 'Sortowanie',
  storeMode: 'Kolejność sklepu',
  storeModeDescription:
    'Produkty układają się według profilu sklepu listy albo według domyślnej kolejności kategorii.',
  manualMode: 'Ręcznie',
  manualModeDescription:
    'Przeciągnij produkty albo użyj strzałek, aby ustawić kolejność tej listy.',
  selectedMode: 'Wybrane sortowanie',
  moveUp: 'Przesuń produkt {{name}} w górę',
  moveDown: 'Przesuń produkt {{name}} w dół',
  emptyTitle: 'Nie ma jeszcze listy zakupów',
  emptyDescription: 'Lista zakupów pokaże tutaj kolejność produktów.',
  noProductsTitle: 'Brak produktów',
  noProductsDescription: 'Dodane produkty zostają na swoim miejscu w kolejności ręcznej.',
  loading: 'Wczytywanie kolejności listy',
  loadError: 'Nie udało się wczytać kolejności listy.',
  listNotFound: 'Ta lista zakupów jest niedostępna.',
  saveError: 'Nie udało się zapisać kolejności listy. Spróbuj ponownie.',
  retry: 'Spróbuj ponownie',
} as const;
