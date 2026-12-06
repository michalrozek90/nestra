import type { ReplaceShoppingPresetEntries, ShoppingPresetEntry } from '@nestra/contracts';

export type ShoppingPresetEntryInput = ReplaceShoppingPresetEntries['entries'][number];

export function orderedPresetEntries(
  entries: readonly ShoppingPresetEntry[],
): readonly ShoppingPresetEntry[] {
  return [...entries].sort(
    (first, second) => first.position - second.position || first.id.localeCompare(second.id),
  );
}

export function presetEntriesToReplaceInput(
  entries: readonly ShoppingPresetEntry[],
): ShoppingPresetEntryInput[] {
  return orderedPresetEntries(entries).map((entry) => ({
    productId: entry.productId,
    quantity: entry.quantity,
  }));
}

export function presetEntriesAfterQuantityChange(
  entries: readonly ShoppingPresetEntry[],
  entryId: string,
  quantity: number,
): ShoppingPresetEntryInput[] {
  return presetEntriesToReplaceInput(
    orderedPresetEntries(entries).map((entry) =>
      entry.id === entryId ? { ...entry, quantity } : entry,
    ),
  );
}

export function presetEntriesAfterRemove(
  entries: readonly ShoppingPresetEntry[],
  entryId: string,
): ShoppingPresetEntryInput[] {
  return presetEntriesToReplaceInput(
    orderedPresetEntries(entries).filter((entry) => entry.id !== entryId),
  );
}

export function presetEntriesAfterProductChange(
  entries: readonly ShoppingPresetEntry[],
  entryId: string,
  productId: string,
  quantity: number,
): ShoppingPresetEntryInput[] {
  const ordered = orderedPresetEntries(entries);
  const source = ordered.find((entry) => entry.id === entryId);

  if (source === undefined) {
    return presetEntriesToReplaceInput(ordered);
  }

  if (source.productId === productId) {
    return presetEntriesAfterQuantityChange(ordered, entryId, quantity);
  }

  const withoutSource = ordered.filter((entry) => entry.id !== entryId);
  const duplicate = withoutSource.find((entry) => entry.productId === productId);

  if (duplicate === undefined) {
    return presetEntriesToReplaceInput(
      withoutSource.map((entry) => entry).concat({ ...source, productId, quantity }),
    );
  }

  const mergedQuantity = Math.min(999, duplicate.quantity + quantity);
  const next = withoutSource.map((entry) =>
    entry.id === duplicate.id ? { ...entry, quantity: mergedQuantity } : entry,
  );

  return presetEntriesToReplaceInput(next);
}

export function presetEntriesAfterAdd(
  entries: readonly ShoppingPresetEntry[],
  productId: string,
  quantity: number,
): ShoppingPresetEntryInput[] {
  const inputs = presetEntriesToReplaceInput(entries);
  const existing = inputs.find((entry) => entry.productId === productId);

  if (existing === undefined) {
    return [...inputs, { productId, quantity }];
  }

  return inputs.map((entry) =>
    entry.productId === productId
      ? { ...entry, quantity: Math.min(999, entry.quantity + quantity) }
      : entry,
  );
}
