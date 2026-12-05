export function manualOrderWithHiddenItems(
  currentItemIds: readonly string[],
  visibleItemIdsInOrder: readonly string[],
  hiddenItemIds: ReadonlySet<string>,
): readonly string[] {
  const visibleItemIds = [...visibleItemIdsInOrder];

  return currentItemIds.map((itemId) => {
    if (hiddenItemIds.has(itemId)) {
      return itemId;
    }

    const nextVisibleItemId = visibleItemIds.shift();

    if (nextVisibleItemId === undefined) {
      return itemId;
    }

    return nextVisibleItemId;
  });
}
