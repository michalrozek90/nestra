import { HttpStatus, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import {
  SHOPPING_LIST_ITEM_LIMIT,
  SHOPPING_LIST_QUANTITY_MAX,
  shoppingListNameSchema,
  type AddShoppingListItem,
  type AddShoppingListItemEnsuringList,
  type ApplyShoppingListPresets,
  type CreateShoppingListFromPreset,
  type ReplaceShoppingListOrder,
  type ShoppingList,
  type ShoppingListSummaryList,
  type UpdateShoppingList,
  type UpdateShoppingListItem,
} from '@nestra/contracts';
import { DataSource, In, QueryFailedError, type EntityManager, type Repository } from 'typeorm';

import { ApiException } from '../common/api.exception';
import { toIsoDateTimeString } from '../common/date-time';
import { DatabaseConnectionService } from '../database/database-connection.service';
import { ShoppingListItemEntity } from './entities/shopping-list-item.entity';
import { ShoppingListEntity } from './entities/shopping-list.entity';
import { ShoppingPresetEntryEntity } from './entities/shopping-preset-entry.entity';
import { ShoppingPresetEntity } from './entities/shopping-preset.entity';
import { ShoppingProductEntity } from './entities/shopping-product.entity';
import { ShoppingStorePreferenceEntity } from './entities/shopping-store-preference.entity';
import { ShoppingStoreProfileCategoryEntity } from './entities/shopping-store-profile-category.entity';
import {
  persistShoppingListPositions,
  persistStoreCategoryOrder,
} from './shopping-list-manual-order';
import { ShoppingProductsService } from './shopping-products.service';
import {
  persistShoppingListStoreOrder,
  persistShoppingListsWithoutExplicitProfile,
} from './shopping-list-store-order';
import { rememberSelectedStoreProfile } from './shopping-store-profile-order';
import { ShoppingStoreProfilesService } from './shopping-store-profiles.service';

@Injectable()
export class ShoppingListsService {
  constructor(
    @InjectRepository(ShoppingListEntity)
    private readonly shoppingListRepository: Repository<ShoppingListEntity>,
    @InjectRepository(ShoppingListItemEntity)
    private readonly shoppingListItemRepository: Repository<ShoppingListItemEntity>,
    @InjectRepository(ShoppingProductEntity)
    private readonly shoppingProductRepository: Repository<ShoppingProductEntity>,
    private readonly shoppingProductsService: ShoppingProductsService,
    private readonly shoppingStoreProfilesService: ShoppingStoreProfilesService,
    private readonly databaseConnectionService: DatabaseConnectionService,
    private readonly dataSource: DataSource,
  ) {}

  async listLists(userId: string): Promise<ShoppingListSummaryList> {
    await this.databaseConnectionService.verifyConnection();
    const lists = await this.shoppingListRepository.find({
      where: { userId },
      order: { updatedAt: 'DESC', id: 'ASC' },
    });

    if (lists.length === 0) {
      return [];
    }

    const counts = await this.dataSource.query<Array<{ list_id: string; item_count: number }>>(
      `
        SELECT list_id, COUNT(*)::int AS item_count
        FROM shopping_list_items
        WHERE list_id = ANY($1::uuid[])
        GROUP BY list_id
      `,
      [lists.map((list) => list.id)],
    );
    const itemCountByListId = new Map(counts.map((count) => [count.list_id, count.item_count]));

    return lists.map((list) => ({
      id: list.id,
      name: list.name,
      storeProfileId: list.storeProfileId,
      sortMode: list.sortMode,
      itemCount: Number(itemCountByListId.get(list.id) ?? 0),
      createdAt: toIsoDateTimeString(list.createdAt),
      updatedAt: toIsoDateTimeString(list.updatedAt),
    }));
  }

  async createList(userId: string, name: string): Promise<ShoppingList> {
    await this.databaseConnectionService.verifyConnection();
    const savedList = await this.shoppingListRepository.save(
      this.shoppingListRepository.create({
        userId,
        name: this.parseListName(name),
        storeProfileId: null,
        sortMode: 'store_profile',
      }),
    );

    return this.toShoppingList(savedList, []);
  }

  async createListFromPreset(
    userId: string,
    listInput: CreateShoppingListFromPreset,
  ): Promise<ShoppingList> {
    await this.databaseConnectionService.verifyConnection();

    return this.dataSource.transaction(async (entityManager) => {
      const presetRepository = entityManager.getRepository(ShoppingPresetEntity);
      const preview = await presetRepository.findOne({
        where: { id: listInput.presetId, userId },
      });

      if (preview === null) {
        throw this.createPresetNotFoundException();
      }

      const preference = await entityManager
        .getRepository(ShoppingStorePreferenceEntity)
        .findOne({ where: { userId } });
      const previewProfileId = preview.storeProfileId ?? preference?.lastSelectedProfileId ?? null;

      if (previewProfileId !== null) {
        await this.shoppingStoreProfilesService.assertOwnedStoreProfile(
          entityManager,
          userId,
          previewProfileId,
        );
      }

      const preset = await presetRepository.findOne({
        where: { id: listInput.presetId, userId },
        lock: { mode: 'pessimistic_write' },
      });

      if (preset === null) {
        throw this.createPresetNotFoundException();
      }

      const resolvedProfileId = preset.storeProfileId ?? preference?.lastSelectedProfileId ?? null;

      if (resolvedProfileId !== null && resolvedProfileId !== previewProfileId) {
        await this.shoppingStoreProfilesService.assertOwnedStoreProfile(
          entityManager,
          userId,
          resolvedProfileId,
        );
      }

      if (resolvedProfileId !== null) {
        await rememberSelectedStoreProfile(entityManager, userId, resolvedProfileId);
      }

      const entries = await entityManager.getRepository(ShoppingPresetEntryEntity).find({
        where: { presetId: preset.id },
        order: { position: 'ASC', id: 'ASC' },
      });

      if (entries.length > SHOPPING_LIST_ITEM_LIMIT) {
        throw this.createItemLimitException();
      }

      const listRepository = entityManager.getRepository(ShoppingListEntity);
      const itemRepository = entityManager.getRepository(ShoppingListItemEntity);
      const savedList = await listRepository.save(
        listRepository.create({
          userId,
          name: this.parseListName(listInput.name ?? preset.name),
          storeProfileId: resolvedProfileId,
          sortMode: 'store_profile',
        }),
      );
      const productIds = entries.map((entry) => entry.productId);
      const products =
        productIds.length === 0
          ? []
          : await entityManager.getRepository(ShoppingProductEntity).find({
              where: { userId, id: In(productIds) },
            });
      const productsById = new Map(products.map((product) => [product.id, product]));
      const quantityByProductId = new Map(
        entries.map((entry) => [entry.productId, entry.quantity]),
      );

      if (resolvedProfileId !== null && productIds.length > 0) {
        await this.insertProductsInProfileOrder(
          entityManager,
          itemRepository,
          savedList.id,
          resolvedProfileId,
          [],
          productIds,
          quantityByProductId,
          productsById,
        );
      } else {
        for (const [index, entry] of entries.entries()) {
          await itemRepository.save(
            itemRepository.create({
              listId: savedList.id,
              productId: entry.productId,
              quantity: entry.quantity,
              position: index,
            }),
          );
        }
      }

      const usedAt = new Date();

      for (const entry of entries) {
        await this.shoppingProductsService.recordShoppingListUsageWithManager(
          entityManager,
          userId,
          entry.productId,
          usedAt,
        );
      }

      await persistShoppingListStoreOrder(entityManager, userId, savedList.id);

      return this.readOwnedList(
        listRepository,
        itemRepository,
        entityManager.getRepository(ShoppingProductEntity),
        userId,
        savedList.id,
      );
    });
  }

  async getList(userId: string, listId: string): Promise<ShoppingList> {
    await this.databaseConnectionService.verifyConnection();

    return this.readOwnedList(
      this.shoppingListRepository,
      this.shoppingListItemRepository,
      this.shoppingProductRepository,
      userId,
      listId,
    );
  }

  async renameList(userId: string, listId: string, name: string): Promise<ShoppingList> {
    return this.updateList(userId, listId, { name });
  }

  async updateList(
    userId: string,
    listId: string,
    listInput: UpdateShoppingList,
  ): Promise<ShoppingList> {
    await this.databaseConnectionService.verifyConnection();
    const normalizedName =
      listInput.name === undefined ? undefined : this.parseListName(listInput.name);

    return this.dataSource.transaction(async (entityManager) => {
      if (typeof listInput.storeProfileId === 'string') {
        await this.shoppingStoreProfilesService.rememberOwnedProfileSelection(
          entityManager,
          userId,
          listInput.storeProfileId,
        );
      }

      const listRepository = entityManager.getRepository(ShoppingListEntity);
      const list = await this.lockOwnedList(listRepository, userId, listId);
      const enteredStoreMode =
        listInput.sortMode === 'store_profile' && list.sortMode !== 'store_profile';
      const profileChanged =
        listInput.storeProfileId !== undefined && listInput.storeProfileId !== list.storeProfileId;

      if (normalizedName !== undefined) {
        list.name = normalizedName;
      }

      if (listInput.storeProfileId === null) {
        list.storeProfileId = null;
      } else if (listInput.storeProfileId !== undefined) {
        list.storeProfileId = listInput.storeProfileId;
      }

      if (listInput.sortMode !== undefined) {
        list.sortMode = listInput.sortMode;
      }

      await listRepository.save(list);

      if (list.sortMode === 'store_profile' && (enteredStoreMode || profileChanged)) {
        await persistStoreCategoryOrder(entityManager, userId, list.id, list.storeProfileId);
      }

      if (listInput.storeProfileId !== undefined && list.sortMode === 'store_profile') {
        await persistShoppingListStoreOrder(entityManager, userId, list.id);

        if (typeof listInput.storeProfileId === 'string') {
          await persistShoppingListsWithoutExplicitProfile(entityManager, userId);
        }
      }

      return this.readOwnedList(
        listRepository,
        entityManager.getRepository(ShoppingListItemEntity),
        entityManager.getRepository(ShoppingProductEntity),
        userId,
        list.id,
      );
    });
  }

  async deleteList(userId: string, listId: string): Promise<void> {
    await this.databaseConnectionService.verifyConnection();
    const deleteResult = await this.shoppingListRepository.delete({ id: listId, userId });

    if (deleteResult.affected !== 1) {
      throw this.createListNotFoundException();
    }
  }

  async addItem(
    userId: string,
    listId: string,
    itemInput: AddShoppingListItem,
  ): Promise<ShoppingList> {
    await this.databaseConnectionService.verifyConnection();

    return this.dataSource.transaction(async (entityManager) =>
      this.insertOrMergeListItem(entityManager, userId, listId, itemInput),
    );
  }

  async addItemEnsuringList(
    userId: string,
    input: AddShoppingListItemEnsuringList,
  ): Promise<ShoppingList> {
    await this.databaseConnectionService.verifyConnection();

    return this.dataSource.transaction(async (entityManager) => {
      // One lock and one transaction: a failed add leaves no list, and a second
      // client adds to the list the first client just created.
      await entityManager.query('SELECT pg_advisory_xact_lock(hashtext($1), hashtext($2))', [
        'nestra.shopping-lists',
        userId,
      ]);
      const listRepository = entityManager.getRepository(ShoppingListEntity);
      const latestList = await listRepository.findOne({
        where: { userId },
        order: { updatedAt: 'DESC', id: 'ASC' },
      });
      const list =
        latestList ??
        (await listRepository.save(
          listRepository.create({
            userId,
            name: this.parseListName(input.listName),
            storeProfileId: null,
          }),
        ));

      return this.insertOrMergeListItem(entityManager, userId, list.id, input.item);
    });
  }

  async updateItem(
    userId: string,
    listId: string,
    itemId: string,
    itemInput: UpdateShoppingListItem,
  ): Promise<ShoppingList> {
    await this.databaseConnectionService.verifyConnection();

    return this.dataSource.transaction(async (entityManager) => {
      const listRepository = entityManager.getRepository(ShoppingListEntity);
      const itemRepository = entityManager.getRepository(ShoppingListItemEntity);
      const list = await this.lockOwnedList(listRepository, userId, listId);
      const item = await this.lockListItem(itemRepository, list.id, itemId);
      const nextQuantity = itemInput.quantity ?? item.quantity;
      let movedProductId: string | undefined;

      if (itemInput.name === undefined) {
        item.quantity = nextQuantity;
        await itemRepository.save(item);
      } else {
        const product = await this.shoppingProductsService.findOrRememberProduct(
          entityManager,
          userId,
          {
            name: itemInput.name,
            ...(itemInput.categoryId === undefined ? {} : { categoryId: itemInput.categoryId }),
          },
        );

        if (product.id === item.productId) {
          item.quantity = nextQuantity;
          await itemRepository.save(item);
        } else {
          const destinationItem = await itemRepository.findOne({
            where: { listId: list.id, productId: product.id },
            lock: { mode: 'pessimistic_write' },
          });

          if (destinationItem === null) {
            item.productId = product.id;
            item.quantity = nextQuantity;
            movedProductId = product.id;
            await itemRepository.save(item);
          } else {
            this.applyQuantityMerge(destinationItem, nextQuantity);
            await itemRepository.save(destinationItem);
            await itemRepository.delete({ id: item.id, listId: list.id });
          }
        }
      }

      await this.touchOwnedList(listRepository, userId, list.id);

      if (itemInput.name !== undefined) {
        await persistShoppingListStoreOrder(
          entityManager,
          userId,
          list.id,
          movedProductId === undefined ? [] : [movedProductId],
        );
      }

      return this.readOwnedList(
        listRepository,
        itemRepository,
        entityManager.getRepository(ShoppingProductEntity),
        userId,
        list.id,
      );
    });
  }

  async applyPresets(
    userId: string,
    listId: string,
    presetInput: ApplyShoppingListPresets,
  ): Promise<ShoppingList> {
    await this.databaseConnectionService.verifyConnection();

    return this.dataSource.transaction(async (entityManager) => {
      const listRepository = entityManager.getRepository(ShoppingListEntity);
      const itemRepository = entityManager.getRepository(ShoppingListItemEntity);
      const list = await this.lockOwnedList(listRepository, userId, listId);
      const items = await itemRepository.find({
        where: { listId: list.id },
        lock: { mode: 'pessimistic_write' },
        order: { position: 'ASC', id: 'ASC' },
      });
      const applications = await this.readPresetApplications(
        entityManager,
        userId,
        presetInput.presetIds,
      );
      const productIds = [
        ...new Set([
          ...items.map((item) => item.productId),
          ...applications.map((application) => application.productId),
        ]),
      ];
      const products =
        productIds.length === 0
          ? []
          : await entityManager.getRepository(ShoppingProductEntity).find({
              where: { userId, id: In(productIds) },
            });
      const productsById = new Map(products.map((product) => [product.id, product]));
      const quantityByProductId = new Map(items.map((item) => [item.productId, item.quantity]));

      for (const application of applications) {
        if (!productsById.has(application.productId)) {
          throw new ApiException(
            'SHOPPING_PRODUCT_NOT_FOUND',
            'The remembered product is missing or is not owned by the authenticated user.',
            HttpStatus.NOT_FOUND,
          );
        }

        const nextQuantity =
          (quantityByProductId.get(application.productId) ?? 0) + application.quantity;

        if (nextQuantity > SHOPPING_LIST_QUANTITY_MAX) {
          throw new ApiException(
            'SHOPPING_LIST_QUANTITY_EXCEEDED',
            'The shopping-list quantity cannot exceed 999.',
            HttpStatus.CONFLICT,
          );
        }

        quantityByProductId.set(application.productId, nextQuantity);
      }

      const newProductIds = applications
        .map((application) => application.productId)
        .filter(
          (productId, index, productIdsInOrder) =>
            !items.some((item) => item.productId === productId) &&
            productIdsInOrder.indexOf(productId) === index,
        );

      if (items.length + newProductIds.length > SHOPPING_LIST_ITEM_LIMIT) {
        throw this.createItemLimitException();
      }

      if (newProductIds.length > 0 && list.storeProfileId !== null && list.sortMode !== 'manual') {
        await this.insertProductsInProfileOrder(
          entityManager,
          itemRepository,
          list.id,
          list.storeProfileId,
          items,
          newProductIds,
          quantityByProductId,
          productsById,
        );
      } else {
        for (const item of items) {
          const nextQuantity = quantityByProductId.get(item.productId);

          if (nextQuantity !== undefined && nextQuantity !== item.quantity) {
            item.quantity = nextQuantity;
            await itemRepository.save(item);
          }
        }

        const maxPosition = items.reduce((highest, item) => Math.max(highest, item.position), -1);

        for (const [index, productId] of newProductIds.entries()) {
          const quantity = quantityByProductId.get(productId);

          if (quantity === undefined) {
            throw new Error('A preset application is missing its merged quantity.');
          }

          await itemRepository.save(
            itemRepository.create({
              listId: list.id,
              productId,
              quantity,
              position: maxPosition + index + 1,
            }),
          );
        }
      }

      const usedAt = new Date();

      for (const application of applications) {
        await this.shoppingProductsService.recordShoppingListUsageWithManager(
          entityManager,
          userId,
          application.productId,
          usedAt,
        );
      }

      if (applications.length > 0) {
        await this.touchOwnedList(listRepository, userId, list.id);
      }

      await persistShoppingListStoreOrder(entityManager, userId, list.id);

      return this.readOwnedList(
        listRepository,
        itemRepository,
        entityManager.getRepository(ShoppingProductEntity),
        userId,
        list.id,
      );
    });
  }

  async replaceManualOrder(
    userId: string,
    listId: string,
    order: ReplaceShoppingListOrder,
  ): Promise<ShoppingList> {
    await this.databaseConnectionService.verifyConnection();

    return this.dataSource.transaction(async (entityManager) => {
      const listRepository = entityManager.getRepository(ShoppingListEntity);
      const itemRepository = entityManager.getRepository(ShoppingListItemEntity);
      const list = await this.lockOwnedList(listRepository, userId, listId);

      if (list.sortMode !== 'manual') {
        throw new ApiException(
          'SHOPPING_LIST_ORDER_NOT_MANUAL',
          'Products can be reordered only while the shopping list uses manual sorting.',
          HttpStatus.CONFLICT,
        );
      }

      const items = await itemRepository.find({
        where: { listId: list.id },
        order: { position: 'ASC', id: 'ASC' },
      });
      const currentIds = items.map((item) => item.id);
      const nextIds = [...order.itemIds];
      const currentIdSet = new Set(currentIds);

      if (
        nextIds.length !== currentIds.length ||
        new Set(nextIds).size !== nextIds.length ||
        nextIds.some((itemId) => !currentIdSet.has(itemId))
      ) {
        throw new ApiException(
          'VALIDATION_FAILED',
          'The manual order must include each product on the list once.',
          HttpStatus.BAD_REQUEST,
        );
      }

      const orderChanged = nextIds.some((itemId, index) => itemId !== currentIds[index]);

      if (orderChanged) {
        await persistShoppingListPositions(entityManager, list.id, nextIds);
        await this.touchOwnedList(listRepository, userId, list.id);
      }

      return this.readOwnedList(
        listRepository,
        itemRepository,
        entityManager.getRepository(ShoppingProductEntity),
        userId,
        list.id,
      );
    });
  }

  async removeItem(userId: string, listId: string, itemId: string): Promise<void> {
    await this.databaseConnectionService.verifyConnection();

    await this.dataSource.transaction(async (entityManager) => {
      const listRepository = entityManager.getRepository(ShoppingListEntity);
      const list = await this.lockOwnedList(listRepository, userId, listId);
      const deleteResult = await entityManager.getRepository(ShoppingListItemEntity).delete({
        id: itemId,
        listId: list.id,
      });

      if (deleteResult.affected !== 1) {
        throw this.createItemNotFoundException();
      }

      await this.touchOwnedList(listRepository, userId, list.id);
    });
  }

  private async insertUniqueItem(
    itemRepository: Repository<ShoppingListItemEntity>,
    listId: string,
    productId: string,
    quantity: number,
  ): Promise<void> {
    const itemCount = await itemRepository.count({ where: { listId } });

    if (itemCount >= SHOPPING_LIST_ITEM_LIMIT) {
      throw this.createItemLimitException();
    }

    const positionRows = await itemRepository.query<
      Array<{ max_position: number | string | null }>
    >(
      `
        SELECT COALESCE(MAX(position), -1) AS max_position
        FROM shopping_list_items
        WHERE list_id = $1
      `,
      [listId],
    );
    const maxPosition = Number(positionRows[0]?.max_position ?? -1);
    const nextPosition = Number.isInteger(maxPosition) ? maxPosition + 1 : 0;

    try {
      await itemRepository.save(
        itemRepository.create({
          listId,
          productId,
          quantity,
          position: nextPosition,
        }),
      );
    } catch (error: unknown) {
      if (isShoppingListItemLimit(error)) {
        throw this.createItemLimitException();
      }

      throw error;
    }
  }

  private applyQuantityMerge(existingItem: ShoppingListItemEntity, quantity: number): void {
    const nextQuantity = existingItem.quantity + quantity;

    if (nextQuantity > SHOPPING_LIST_QUANTITY_MAX) {
      throw new ApiException(
        'SHOPPING_LIST_QUANTITY_EXCEEDED',
        'The shopping-list quantity cannot exceed 999.',
        HttpStatus.CONFLICT,
      );
    }

    existingItem.quantity = nextQuantity;
  }

  private async readPresetApplications(
    entityManager: EntityManager,
    userId: string,
    presetIds: readonly string[],
  ): Promise<readonly { productId: string; quantity: number }[]> {
    const presetRepository = entityManager.getRepository(ShoppingPresetEntity);
    const uniquePresetIds = [...new Set(presetIds)].sort();

    for (const presetId of uniquePresetIds) {
      const preset = await presetRepository.findOne({
        where: { id: presetId, userId },
        lock: { mode: 'pessimistic_write' },
      });

      if (preset === null) {
        throw this.createPresetNotFoundException();
      }
    }

    const entries = await entityManager.getRepository(ShoppingPresetEntryEntity).find({
      where: { presetId: In(uniquePresetIds) },
      order: { position: 'ASC', id: 'ASC' },
    });
    const entriesByPresetId = new Map<string, ShoppingPresetEntryEntity[]>();

    for (const entry of entries) {
      const presetEntries = entriesByPresetId.get(entry.presetId) ?? [];
      presetEntries.push(entry);
      entriesByPresetId.set(entry.presetId, presetEntries);
    }

    return presetIds.flatMap((presetId) =>
      (entriesByPresetId.get(presetId) ?? []).map((entry) => ({
        productId: entry.productId,
        quantity: entry.quantity,
      })),
    );
  }

  private async insertProductsInProfileOrder(
    entityManager: EntityManager,
    itemRepository: Repository<ShoppingListItemEntity>,
    listId: string,
    storeProfileId: string,
    items: readonly ShoppingListItemEntity[],
    newProductIds: readonly string[],
    quantityByProductId: ReadonlyMap<string, number>,
    productsById: ReadonlyMap<string, ShoppingProductEntity>,
  ): Promise<void> {
    const categoryRows = await entityManager
      .getRepository(ShoppingStoreProfileCategoryEntity)
      .find({
        where: { profileId: storeProfileId },
        order: { position: 'ASC', id: 'ASC' },
      });
    const categoryRank = new Map(categoryRows.map((row) => [row.categoryId, row.position]));
    const orderedProductIds = placeNewProductsByCategory(
      items.map((item) => ({
        productId: item.productId,
        categoryId: requiredProduct(productsById, item.productId).categoryId,
      })),
      newProductIds.map((productId) => ({
        productId,
        categoryId: requiredProduct(productsById, productId).categoryId,
      })),
      categoryRank,
    );
    const positionByProductId = new Map(
      orderedProductIds.map((productId, index) => [productId, index]),
    );

    await itemRepository.query(
      `
        UPDATE shopping_list_items
        SET position = position + 1000000
        WHERE list_id = $1
      `,
      [listId],
    );

    for (const item of items) {
      const nextQuantity = quantityByProductId.get(item.productId);
      const nextPosition = positionByProductId.get(item.productId);

      if (nextQuantity === undefined || nextPosition === undefined) {
        throw new Error('A preset application is missing an existing list row.');
      }

      await itemRepository.update(
        { id: item.id, listId },
        { quantity: nextQuantity, position: nextPosition },
      );
    }

    for (const productId of newProductIds) {
      const quantity = quantityByProductId.get(productId);
      const position = positionByProductId.get(productId);

      if (quantity === undefined || position === undefined) {
        throw new Error('A preset application is missing its merged quantity.');
      }

      await itemRepository.save(
        itemRepository.create({
          listId,
          productId,
          quantity,
          position,
        }),
      );
    }
  }

  private async lockListItem(
    repository: Repository<ShoppingListItemEntity>,
    listId: string,
    itemId: string,
  ): Promise<ShoppingListItemEntity> {
    const item = await repository.findOne({
      where: { id: itemId, listId },
      lock: { mode: 'pessimistic_write' },
    });

    if (item === null) {
      throw this.createItemNotFoundException();
    }

    return item;
  }

  private async insertOrMergeListItem(
    entityManager: EntityManager,
    userId: string,
    listId: string,
    itemInput: AddShoppingListItem,
  ): Promise<ShoppingList> {
    const quantity = itemInput.quantity ?? 1;
    const listRepository = entityManager.getRepository(ShoppingListEntity);
    const itemRepository = entityManager.getRepository(ShoppingListItemEntity);
    const list = await this.lockOwnedList(listRepository, userId, listId);
    const product = await this.shoppingProductsService.findOrRememberProduct(
      entityManager,
      userId,
      {
        ...(itemInput.productId === undefined ? {} : { productId: itemInput.productId }),
        ...(itemInput.name === undefined ? {} : { name: itemInput.name }),
        ...(itemInput.categoryId === undefined ? {} : { categoryId: itemInput.categoryId }),
      },
    );
    const existingItem = await itemRepository.findOne({
      where: { listId: list.id, productId: product.id },
      lock: { mode: 'pessimistic_write' },
    });

    if (existingItem === null) {
      await this.insertUniqueItem(itemRepository, list.id, product.id, quantity);
    } else {
      this.applyQuantityMerge(existingItem, quantity);
      await itemRepository.save(existingItem);
    }

    await this.shoppingProductsService.recordShoppingListUsageWithManager(
      entityManager,
      userId,
      product.id,
      new Date(),
    );
    await this.touchOwnedList(listRepository, userId, list.id);

    if (await this.shouldApplyStoreOrderOnItemChange(entityManager, userId, list)) {
      await persistShoppingListStoreOrder(entityManager, userId, list.id);
    }

    return this.readOwnedList(
      listRepository,
      itemRepository,
      entityManager.getRepository(ShoppingProductEntity),
      userId,
      list.id,
    );
  }

  private async shouldApplyStoreOrderOnItemChange(
    entityManager: EntityManager,
    userId: string,
    list: ShoppingListEntity,
  ): Promise<boolean> {
    if (list.sortMode === 'manual') {
      return false;
    }

    if (list.storeProfileId !== null) {
      return true;
    }

    const preference = await entityManager.getRepository(ShoppingStorePreferenceEntity).findOne({
      where: { userId },
    });

    return (
      preference?.lastSelectedProfileId !== null && preference?.lastSelectedProfileId !== undefined
    );
  }

  private async touchOwnedList(
    listRepository: Repository<ShoppingListEntity>,
    userId: string,
    listId: string,
  ): Promise<void> {
    await listRepository
      .createQueryBuilder()
      .update(ShoppingListEntity)
      .set({ updatedAt: () => 'now()' })
      .where('id = :listId', { listId })
      .andWhere('user_id = :userId', { userId })
      .execute();
  }

  private async lockOwnedList(
    repository: Repository<ShoppingListEntity>,
    userId: string,
    listId: string,
  ): Promise<ShoppingListEntity> {
    const list = await repository.findOne({
      where: { id: listId, userId },
      lock: { mode: 'pessimistic_write' },
    });

    if (list === null) {
      throw this.createListNotFoundException();
    }

    return list;
  }

  private async readOwnedList(
    listRepository: Repository<ShoppingListEntity>,
    itemRepository: Repository<ShoppingListItemEntity>,
    productRepository: Repository<ShoppingProductEntity>,
    userId: string,
    listId: string,
  ): Promise<ShoppingList> {
    const list = await listRepository.findOne({ where: { id: listId, userId } });

    if (list === null) {
      throw this.createListNotFoundException();
    }

    const items = await itemRepository.find({
      where: { listId: list.id },
      order: { position: 'ASC', id: 'ASC' },
    });
    const products =
      items.length === 0
        ? []
        : await productRepository.find({
            where: { userId, id: In(items.map((item) => item.productId)) },
          });
    const productsById = new Map(products.map((product) => [product.id, product]));

    return this.toShoppingList(
      list,
      items.map((item) => {
        const product = productsById.get(item.productId);

        if (product === undefined) {
          throw new Error('A shopping-list row is missing its remembered product.');
        }

        return {
          id: item.id,
          productId: product.id,
          name: product.name,
          categoryId: product.categoryId,
          quantity: item.quantity,
          position: item.position,
        };
      }),
    );
  }

  private parseListName(name: string): string {
    const parsedName = shoppingListNameSchema.safeParse(name);

    if (!parsedName.success) {
      throw new ApiException(
        'VALIDATION_FAILED',
        'The shopping list name is invalid.',
        HttpStatus.BAD_REQUEST,
      );
    }

    return parsedName.data;
  }

  private createListNotFoundException(): ApiException {
    return new ApiException(
      'SHOPPING_LIST_NOT_FOUND',
      'The shopping list is missing or is not owned by the authenticated user.',
      HttpStatus.NOT_FOUND,
    );
  }

  private createPresetNotFoundException(): ApiException {
    return new ApiException(
      'SHOPPING_PRESET_NOT_FOUND',
      'The shopping preset is missing or is not owned by the authenticated user.',
      HttpStatus.NOT_FOUND,
    );
  }

  private createItemNotFoundException(): ApiException {
    return new ApiException(
      'SHOPPING_LIST_ITEM_NOT_FOUND',
      'The shopping-list item is missing or is not on a list owned by the authenticated user.',
      HttpStatus.NOT_FOUND,
    );
  }

  private createItemLimitException(): ApiException {
    return new ApiException(
      'SHOPPING_LIST_ITEM_LIMIT_REACHED',
      'A shopping list cannot contain more than 250 products.',
      HttpStatus.CONFLICT,
    );
  }

  private toShoppingList(list: ShoppingListEntity, items: ShoppingList['items']): ShoppingList {
    return {
      id: list.id,
      name: list.name,
      storeProfileId: list.storeProfileId,
      sortMode: list.sortMode,
      items,
      createdAt: toIsoDateTimeString(list.createdAt),
      updatedAt: toIsoDateTimeString(list.updatedAt),
    };
  }
}

function requiredProduct(
  productsById: ReadonlyMap<string, ShoppingProductEntity>,
  productId: string,
): ShoppingProductEntity {
  const product = productsById.get(productId);

  if (product === undefined) {
    throw new Error('A shopping-list row is missing its remembered product.');
  }

  return product;
}

function placeNewProductsByCategory(
  existingItems: readonly { productId: string; categoryId: string }[],
  newProducts: readonly { productId: string; categoryId: string }[],
  categoryRank: ReadonlyMap<string, number>,
): string[] {
  const unknownRank = categoryRank.size === 0 ? 0 : Math.max(...categoryRank.values()) + 1;
  const rankFor = (categoryId: string): number => categoryRank.get(categoryId) ?? unknownRank;
  const ordered = existingItems.map((item) => item.productId);
  const categoryByProductId = new Map(
    [...existingItems, ...newProducts].map((item) => [item.productId, item.categoryId]),
  );

  for (const product of newProducts) {
    const rank = rankFor(product.categoryId);
    let insertAt = 0;

    for (const [index, productId] of ordered.entries()) {
      const categoryId = categoryByProductId.get(productId);

      if (categoryId !== undefined && rankFor(categoryId) <= rank) {
        insertAt = index + 1;
      }
    }

    ordered.splice(insertAt, 0, product.productId);
  }

  return ordered;
}

function isShoppingListItemLimit(error: unknown): boolean {
  return (
    error instanceof QueryFailedError &&
    typeof error.message === 'string' &&
    error.message.includes('shopping list item limit reached')
  );
}
