import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  addShoppingListItemEnsuringListSchema,
  addShoppingListItemSchema,
  applyShoppingListPresetsSchema,
  createShoppingListFromPresetSchema,
  SHOPPING_LIST_ITEM_LIMIT,
  SHOPPING_LIST_NAME_MAX_LENGTH,
  SHOPPING_LIST_PRESET_APPLICATION_LIMIT,
  shoppingListNameSchema,
  updateShoppingListItemSchema,
  updateShoppingListSchema,
} from '@nestra/contracts';

describe('shopping list contracts', () => {
  it('normalizes a list name and rejects a name longer than 40 characters', () => {
    assert.equal(shoppingListNameSchema.parse('  Weekend   list '), 'Weekend list');
    assert.equal(
      shoppingListNameSchema.safeParse('a'.repeat(SHOPPING_LIST_NAME_MAX_LENGTH)).success,
      true,
    );
    assert.equal(
      shoppingListNameSchema.safeParse('a'.repeat(SHOPPING_LIST_NAME_MAX_LENGTH + 1)).success,
      false,
    );
  });

  it('accepts one product identity and a quantity that stays within 1 to 999', () => {
    assert.equal(addShoppingListItemSchema.safeParse({ name: 'Milk', quantity: 2 }).success, true);
    assert.equal(addShoppingListItemSchema.safeParse({}).success, false);
    assert.equal(
      addShoppingListItemSchema.safeParse({
        productId: '7a1e9c42-0d58-4b63-a2f4-6c8d1e5b9037',
        name: 'Milk',
      }).success,
      false,
    );
    assert.equal(
      addShoppingListItemSchema.safeParse({ name: 'Milk', quantity: 1000 }).success,
      false,
    );
    assert.equal(SHOPPING_LIST_ITEM_LIMIT, 250);
    assert.equal(SHOPPING_LIST_PRESET_APPLICATION_LIMIT, 20);
  });

  it('accepts a first product together with the list name', () => {
    const parsed = addShoppingListItemEnsuringListSchema.safeParse({
      listName: '  Shopping   list ',
      item: { name: 'Eggs' },
    });
    assert.equal(parsed.success, true);
    if (parsed.success) {
      assert.equal(parsed.data.listName, 'Shopping list');
      assert.deepEqual(parsed.data.item, { name: 'Eggs' });
    }
  });

  it('accepts repeated presets and rejects an empty application', () => {
    const presetId = '7a1e9c42-0d58-4b63-a2f4-6c8d1e5b9037';
    assert.equal(applyShoppingListPresetsSchema.safeParse({ presetIds: [presetId] }).success, true);
    assert.equal(
      applyShoppingListPresetsSchema.safeParse({ presetIds: [presetId, presetId] }).success,
      true,
    );
    assert.equal(applyShoppingListPresetsSchema.safeParse({ presetIds: [] }).success, false);
    assert.equal(
      createShoppingListFromPresetSchema.safeParse({ presetIds: [presetId] }).success,
      false,
    );
    assert.equal(
      createShoppingListFromPresetSchema.safeParse({ presetId, name: 'Saturday' }).success,
      true,
    );
    assert.equal(
      applyShoppingListPresetsSchema.safeParse({
        presetIds: Array.from({ length: 21 }, () => presetId),
      }).success,
      false,
    );
  });

  it('accepts a sort mode change and rejects an empty list update', () => {
    assert.equal(updateShoppingListSchema.safeParse({ sortMode: 'manual' }).success, true);
    assert.equal(updateShoppingListSchema.safeParse({ sortMode: 'store_profile' }).success, true);
    assert.equal(updateShoppingListSchema.safeParse({}).success, false);
    assert.equal(updateShoppingListSchema.safeParse({ sortMode: 'custom' }).success, false);
  });

  it('accepts a list-row quantity or name change and rejects an empty edit', () => {
    assert.equal(updateShoppingListItemSchema.safeParse({ quantity: 1 }).success, true);
    assert.equal(updateShoppingListItemSchema.safeParse({ quantity: 999 }).success, true);
    assert.equal(updateShoppingListItemSchema.safeParse({ name: 'Oat milk' }).success, true);
    assert.equal(updateShoppingListItemSchema.safeParse({ quantity: 0 }).success, false);
    assert.equal(updateShoppingListItemSchema.safeParse({}).success, false);
    assert.equal(
      updateShoppingListItemSchema.safeParse({
        categoryId: '7a1e9c42-0d58-4b63-a2f4-6c8d1e5b9037',
      }).success,
      false,
    );
  });
});
