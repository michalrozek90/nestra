import type { ShoppingRemoval } from '../undo/shopping-undo-queue';

export function withoutPendingEntities<T extends { readonly id: string }>(
  entities: readonly T[],
  pendingRemovals: readonly ShoppingRemoval[],
  kind: 'list' | 'preset',
): readonly T[] {
  const hiddenIds = new Set(
    pendingRemovals.flatMap((removal) => (removal.kind === kind ? [removal.id] : [])),
  );

  return entities.filter((entity) => !hiddenIds.has(entity.id));
}
