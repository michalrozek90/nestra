import {
  ensureShoppingOtherCategoryLast,
  sortShoppingCategoryIdsForDisplay,
} from '@nestra/contracts';
import { In, IsNull, type EntityManager } from 'typeorm';

import { ShoppingCategoryEntity } from './entities/shopping-category.entity';
import { mapShoppingCategoryEntity } from './shopping-category-entity-map';
import { ShoppingListItemEntity } from './entities/shopping-list-item.entity';
import { ShoppingListEntity } from './entities/shopping-list.entity';
import { ShoppingProductEntity } from './entities/shopping-product.entity';
import { ShoppingStorePreferenceEntity } from './entities/shopping-store-preference.entity';
import { ShoppingStoreProfileCategoryEntity } from './entities/shopping-store-profile-category.entity';
import { ShoppingStoreProfileEntity } from './entities/shopping-store-profile.entity';

const SHOPPING_LIST_POSITION_REORDER_OFFSET = 1_000_000;

type ShoppingListItemSortKey = {
  readonly id: string;
  readonly productId: string;
  readonly categoryId: string;
  readonly position: number;
};

export function orderShoppingListItemsByCategory<T extends ShoppingListItemSortKey>(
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

export async function persistShoppingListStoreOrder(
  entityManager: EntityManager,
  userId: string,
  listId: string,
  productIdsMovedToCategoryEnd: readonly string[] = [],
): Promise<void> {
  const list = await entityManager.getRepository(ShoppingListEntity).findOne({
    where: { id: listId, userId },
  });

  if (list === null || list.sortMode === 'manual') {
    return;
  }

  const items = await entityManager.getRepository(ShoppingListItemEntity).find({
    where: { listId: list.id },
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
  const categoryIds = await resolveShoppingListCategoryOrder(
    entityManager,
    userId,
    list.storeProfileId,
  );
  const movedProductIds = new Set(productIdsMovedToCategoryEnd);
  let movedPosition = items.reduce((highest, item) => Math.max(highest, item.position), -1);
  const sortable: ShoppingListItemSortKey[] = [];

  for (const item of items) {
    const categoryId = categoryIdByProductId.get(item.productId);

    if (categoryId === undefined) {
      throw new Error('A shopping-list row is missing its remembered product.');
    }

    if (movedProductIds.has(item.productId)) {
      movedPosition += 1;
    }

    sortable.push({
      id: item.id,
      productId: item.productId,
      categoryId,
      position: movedProductIds.has(item.productId) ? movedPosition : item.position,
    });
  }

  const ordered = orderShoppingListItemsByCategory(sortable, categoryIds);
  const storedPositionById = new Map(items.map((item) => [item.id, item.position]));
  const positionsMatch = ordered.every((item, index) => storedPositionById.get(item.id) === index);

  if (positionsMatch) {
    return;
  }

  await entityManager.query(
    `
      UPDATE shopping_list_items
      SET position = position + $2,
          updated_at = now()
      WHERE list_id = $1
    `,
    [list.id, SHOPPING_LIST_POSITION_REORDER_OFFSET],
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
    [ordered.map((item) => item.id), ordered.map((_item, index) => index), list.id],
  );
}

export async function persistShoppingListsWithoutExplicitProfile(
  entityManager: EntityManager,
  userId: string,
): Promise<void> {
  const lists = await entityManager.getRepository(ShoppingListEntity).find({
    where: { userId, storeProfileId: IsNull() },
    select: { id: true },
  });

  for (const list of lists) {
    await persistShoppingListStoreOrder(entityManager, userId, list.id);
  }
}

export async function persistShoppingListsUsingProfile(
  entityManager: EntityManager,
  userId: string,
  profileId: string,
): Promise<void> {
  const explicitLists = await entityManager.getRepository(ShoppingListEntity).find({
    where: { userId, storeProfileId: profileId },
    select: { id: true },
  });
  const preference = await entityManager.getRepository(ShoppingStorePreferenceEntity).findOne({
    where: { userId },
  });
  const implicitLists =
    preference?.lastSelectedProfileId === profileId
      ? await entityManager.getRepository(ShoppingListEntity).find({
          where: { userId, storeProfileId: IsNull() },
          select: { id: true },
        })
      : [];
  const listIds = new Set([
    ...explicitLists.map((list) => list.id),
    ...implicitLists.map((list) => list.id),
  ]);

  for (const listId of listIds) {
    await persistShoppingListStoreOrder(entityManager, userId, listId);
  }
}

export async function persistShoppingListsContainingProducts(
  entityManager: EntityManager,
  userId: string,
  productIds: readonly string[],
  productIdsMovedToCategoryEnd: readonly string[] = productIds,
): Promise<void> {
  if (productIds.length === 0) {
    return;
  }

  const rows = await entityManager.query<Array<{ list_id: string }>>(
    `
      SELECT DISTINCT item.list_id
      FROM shopping_list_items AS item
      INNER JOIN shopping_lists AS list ON list.id = item.list_id
      WHERE list.user_id = $1
        AND item.product_id = ANY($2::uuid[])
    `,
    [userId, productIds],
  );

  for (const row of rows) {
    await persistShoppingListStoreOrder(
      entityManager,
      userId,
      row.list_id,
      productIdsMovedToCategoryEnd,
    );
  }
}

async function resolveShoppingListCategoryOrder(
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
  const lastUsedCategoryIds =
    preference?.lastSelectedProfileId === null || preference?.lastSelectedProfileId === undefined
      ? null
      : await listOwnedProfileCategoryIds(entityManager, userId, preference.lastSelectedProfileId);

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
