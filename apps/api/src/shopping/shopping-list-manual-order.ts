import {
  ensureShoppingOtherCategoryLast,
  sortShoppingCategoryIdsForDisplay,
} from '@nestra/contracts';
import { In, type EntityManager } from 'typeorm';

import { ShoppingCategoryEntity } from './entities/shopping-category.entity';
import { mapShoppingCategoryEntity } from './shopping-category-entity-map';
import { ShoppingListItemEntity } from './entities/shopping-list-item.entity';
import { ShoppingProductEntity } from './entities/shopping-product.entity';
import { ShoppingStorePreferenceEntity } from './entities/shopping-store-preference.entity';
import { ShoppingStoreProfileCategoryEntity } from './entities/shopping-store-profile-category.entity';
import { ShoppingStoreProfileEntity } from './entities/shopping-store-profile.entity';

type OrderedListItem = {
  readonly id: string;
  readonly categoryId: string;
  readonly position: number;
};

export function orderShoppingItemsByCategory<T extends OrderedListItem>(
  items: readonly T[],
  categoryIdsInOrder: readonly string[],
): T[] {
  const rankByCategoryId = new Map(
    categoryIdsInOrder.map((categoryId, index) => [categoryId, index]),
  );
  const unknownRank = categoryIdsInOrder.length;

  return [...items].sort((left, right) => {
    const leftRank = rankByCategoryId.get(left.categoryId) ?? unknownRank;
    const rightRank = rankByCategoryId.get(right.categoryId) ?? unknownRank;

    if (leftRank !== rightRank) {
      return leftRank - rightRank;
    }

    if (left.position !== right.position) {
      return left.position - right.position;
    }

    if (left.id < right.id) {
      return -1;
    }

    if (left.id > right.id) {
      return 1;
    }

    return 0;
  });
}

export async function persistShoppingListPositions(
  entityManager: EntityManager,
  listId: string,
  orderedItemIds: readonly string[],
): Promise<void> {
  if (orderedItemIds.length === 0) {
    return;
  }

  await entityManager.query(
    `
      UPDATE shopping_list_items
      SET position = position + 1000000
      WHERE list_id = $1
    `,
    [listId],
  );
  await entityManager.query(
    `
      UPDATE shopping_list_items AS item
      SET position = ranked.next_position,
          updated_at = now()
      FROM unnest($1::uuid[], $2::int[]) AS ranked(id, next_position)
      WHERE item.list_id = $3
        AND item.id = ranked.id
    `,
    [orderedItemIds, orderedItemIds.map((_itemId, index) => index), listId],
  );
}

export async function persistStoreCategoryOrder(
  entityManager: EntityManager,
  userId: string,
  listId: string,
  storeProfileId: string | null,
): Promise<void> {
  const items = await entityManager.getRepository(ShoppingListItemEntity).find({
    where: { listId },
    order: { position: 'ASC', id: 'ASC' },
  });

  if (items.length === 0) {
    return;
  }

  const products = await entityManager.getRepository(ShoppingProductEntity).find({
    where: { userId, id: In(items.map((item) => item.productId)) },
  });
  const categoryIdByProductId = new Map(
    products.map((product) => [product.id, product.categoryId]),
  );
  const categoryIds = await resolveStoreCategoryIds(entityManager, userId, storeProfileId);
  const sortable = items.map((item) => {
    const categoryId = categoryIdByProductId.get(item.productId);

    if (categoryId === undefined) {
      throw new Error('A shopping-list row is missing its remembered product.');
    }

    return { id: item.id, categoryId, position: item.position };
  });
  const ordered = orderShoppingItemsByCategory(sortable, categoryIds);
  const alreadyOrdered = ordered.every((item, index) => item.id === items[index]?.id);

  if (alreadyOrdered && items.every((item, index) => item.position === index)) {
    return;
  }

  await persistShoppingListPositions(
    entityManager,
    listId,
    ordered.map((item) => item.id),
  );
}

async function resolveStoreCategoryIds(
  entityManager: EntityManager,
  userId: string,
  explicitProfileId: string | null,
): Promise<readonly string[]> {
  const defaultCategoryIds = await listDefaultCategoryIds(entityManager, userId);
  const explicitCategoryIds =
    explicitProfileId === null
      ? null
      : await listOwnedProfileCategoryIds(entityManager, userId, explicitProfileId);

  if (explicitCategoryIds !== null) {
    return appendMissingCategories(explicitCategoryIds, defaultCategoryIds);
  }

  const preference = await entityManager.getRepository(ShoppingStorePreferenceEntity).findOne({
    where: { userId },
  });
  const lastUsedProfileId = preference?.lastSelectedProfileId ?? null;
  const lastUsedCategoryIds =
    lastUsedProfileId === null
      ? null
      : await listOwnedProfileCategoryIds(entityManager, userId, lastUsedProfileId);

  if (lastUsedCategoryIds !== null) {
    return appendMissingCategories(lastUsedCategoryIds, defaultCategoryIds);
  }

  return defaultCategoryIds;
}

function appendMissingCategories(
  categoryIds: readonly string[],
  defaultCategoryIds: readonly string[],
): readonly string[] {
  const seen = new Set(categoryIds);

  return ensureShoppingOtherCategoryLast([
    ...categoryIds,
    ...defaultCategoryIds.filter((categoryId) => !seen.has(categoryId)),
  ]);
}

async function listDefaultCategoryIds(
  entityManager: EntityManager,
  userId: string,
): Promise<readonly string[]> {
  const categories = await entityManager
    .getRepository(ShoppingCategoryEntity)
    .createQueryBuilder('category')
    .where('category.kind = :builtInKind OR category.userId = :userId', {
      builtInKind: 'built_in',
      userId,
    })
    .orderBy('category.builtInPosition', 'ASC', 'NULLS LAST')
    .addOrderBy('category.nameKey', 'ASC')
    .addOrderBy('category.createdAt', 'ASC')
    .addOrderBy('category.id', 'ASC')
    .getMany();

  return sortShoppingCategoryIdsForDisplay(categories.map(mapShoppingCategoryEntity));
}

async function listOwnedProfileCategoryIds(
  entityManager: EntityManager,
  userId: string,
  profileId: string,
): Promise<readonly string[] | null> {
  const profile = await entityManager.getRepository(ShoppingStoreProfileEntity).findOne({
    where: { id: profileId, userId },
  });

  if (profile === null) {
    return null;
  }

  const rows = await entityManager.getRepository(ShoppingStoreProfileCategoryEntity).find({
    where: { profileId: profile.id },
    order: { position: 'ASC', id: 'ASC' },
  });

  return rows.map((row) => row.categoryId);
}
