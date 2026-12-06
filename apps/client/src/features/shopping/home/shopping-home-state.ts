import {
  shoppingListNameSchema,
  shoppingPresetNameSchema,
  type ShoppingListItem,
  type ShoppingListSummary,
  type ShoppingPresetSummary,
} from '@nestra/contracts';
import { z } from 'zod';

import type { ShoppingRemoval } from '../undo/shopping-undo-queue';

export type ShoppingHomeView = 'lists' | 'presets';

export function resolveShoppingHomeView(view: string | string[] | undefined): ShoppingHomeView {
  const selectedView = Array.isArray(view) ? view[0] : view;
  return selectedView === 'presets' ? 'presets' : 'lists';
}

export function parseShoppingListName(name: string): string | null {
  const parsedName = shoppingListNameSchema.safeParse(name);
  return parsedName.success ? parsedName.data : null;
}

export function parseShoppingPresetName(name: string): string | null {
  const parsedName = shoppingPresetNameSchema.safeParse(name);
  return parsedName.success ? parsedName.data : null;
}

export function isShoppingListId(listId: string): boolean {
  return z.uuid().safeParse(listId).success;
}

export function visibleShoppingPresets(
  presets: readonly ShoppingPresetSummary[],
  pendingRemovals: readonly ShoppingRemoval[],
): readonly ShoppingPresetSummary[] {
  const pendingPresetIds = new Set(
    pendingRemovals.filter((removal) => removal.kind === 'preset').map((removal) => removal.id),
  );

  return presets.filter((preset) => !pendingPresetIds.has(preset.id));
}

export function visibleShoppingLists(
  lists: readonly ShoppingListSummary[],
  pendingRemovals: readonly ShoppingRemoval[],
): readonly ShoppingListSummary[] {
  const pendingListIds = new Set(
    pendingRemovals.filter((removal) => removal.kind === 'list').map((removal) => removal.id),
  );

  return lists.filter((list) => !pendingListIds.has(list.id));
}

export function visibleShoppingPresets(
  presets: readonly ShoppingPresetSummary[],
  pendingRemovals: readonly ShoppingRemoval[],
): readonly ShoppingPresetSummary[] {
  const pendingPresetIds = new Set(
    pendingRemovals.filter((removal) => removal.kind === 'preset').map((removal) => removal.id),
  );

  return presets.filter((preset) => !pendingPresetIds.has(preset.id));
}

export function orderedShoppingListItems(
  items: readonly ShoppingListItem[],
): readonly ShoppingListItem[] {
  return [...items].sort(
    (first, second) => first.position - second.position || first.id.localeCompare(second.id),
  );
}

export function visibleShoppingListItems(
  items: readonly ShoppingListItem[],
  listId: string,
  pendingRemovals: readonly ShoppingRemoval[],
): readonly ShoppingListItem[] {
  const pendingItemIds = new Set(
    pendingRemovals
      .filter((removal) => removal.kind === 'list-item' && removal.containerId === listId)
      .map((removal) => removal.id),
  );

  return items.filter((item) => !pendingItemIds.has(item.id));
}
