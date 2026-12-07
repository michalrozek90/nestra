import {
  SHOPPING_LIST_QUANTITY_MAX,
  SHOPPING_LIST_QUANTITY_MIN,
  SHOPPING_PRODUCT_NAME_MAX_LENGTH,
  shoppingProductNameSchema,
} from '@nestra/contracts';

export const SHOPPING_PRODUCT_ROW_HEIGHT_PX = 64;

export function getShoppingProductRowHeightPx(fontScale: number): number {
  if (!Number.isFinite(fontScale) || fontScale <= 0) {
    return SHOPPING_PRODUCT_ROW_HEIGHT_PX;
  }

  return Math.round(SHOPPING_PRODUCT_ROW_HEIGHT_PX * fontScale);
}

export const shoppingProductEntryEditor = {
  maxLength: SHOPPING_PRODUCT_NAME_MAX_LENGTH,
  multiline: true,
  scrollEnabled: false,
} as const;

export type ShoppingQuantityDirection = 'decrement' | 'increment';

export function nextShoppingListQuantity(
  quantity: number,
  direction: ShoppingQuantityDirection,
): number | null {
  if (direction === 'decrement') {
    return quantity <= SHOPPING_LIST_QUANTITY_MIN ? null : quantity - 1;
  }

  return quantity >= SHOPPING_LIST_QUANTITY_MAX ? null : quantity + 1;
}

export function buildShoppingListQuantityUpdate(
  quantity: number,
  direction: ShoppingQuantityDirection,
): { readonly quantity: number } | null {
  const nextQuantity = nextShoppingListQuantity(quantity, direction);

  if (nextQuantity === null) {
    return null;
  }

  return { quantity: nextQuantity };
}

export function getShoppingProductRowItemLayout(
  fontScale: number,
  _data: ArrayLike<unknown> | null | undefined,
  index: number,
) {
  const length = getShoppingProductRowHeightPx(fontScale);

  return {
    length,
    offset: length * index,
    index,
  };
}

export function planShoppingProductEntryUpdate(input: {
  readonly currentName: string;
  readonly draftName: string;
}): { readonly name: string } | null {
  const parsedName = shoppingProductNameSchema.safeParse(input.draftName);

  if (!parsedName.success || parsedName.data === input.currentName) {
    return null;
  }

  return { name: parsedName.data };
}
