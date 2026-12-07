import {
  getShoppingBuiltInCategoryLabels,
  shoppingBuiltInCategoryKeySchema,
  type ShoppingCategory,
} from '@nestra/contracts';

import { ApiException } from '../common/api.exception';
import { toIsoDateTimeString } from '../common/date-time';
import type { ShoppingCategoryEntity } from './entities/shopping-category.entity';

export function mapShoppingCategoryEntity(category: ShoppingCategoryEntity): ShoppingCategory {
  const createdAt = toIsoDateTimeString(category.createdAt);
  const updatedAt = toIsoDateTimeString(category.updatedAt);

  if (category.kind === 'built_in') {
    const parsedKey = shoppingBuiltInCategoryKeySchema.safeParse(category.builtInKey);

    if (!parsedKey.success || category.name !== null || category.userId !== null) {
      throw createInvalidCategoryException();
    }

    return {
      id: category.id,
      kind: 'built_in',
      builtInKey: parsedKey.data,
      name: null,
      labels: getShoppingBuiltInCategoryLabels(parsedKey.data),
      createdAt,
      updatedAt,
    };
  }

  if (category.name === null || category.builtInKey !== null || category.userId === null) {
    throw createInvalidCategoryException();
  }

  return {
    id: category.id,
    kind: 'custom',
    builtInKey: null,
    name: category.name,
    labels: null,
    createdAt,
    updatedAt,
  };
}

function createInvalidCategoryException(): ApiException {
  return new ApiException('INTERNAL_SERVER_ERROR', 'An unexpected error occurred.', 500);
}
