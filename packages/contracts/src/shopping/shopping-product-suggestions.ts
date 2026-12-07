import { z } from 'zod';

import type { AddShoppingListItem } from './shopping-list.schema';
import {
  SHOPPING_PRODUCT_NAME_KEY_MAX_LENGTH,
  shoppingProductNameSchema,
} from './shopping-product.schema';
import { toShoppingComparisonKey } from './shopping-text';

export const SHOPPING_PRODUCT_SUGGESTION_LIMIT = 10;

export const SHOPPING_PRODUCT_SUGGESTION_RECENCY_SCALE = 1000;

const MILLISECONDS_PER_DAY = 86_400_000;

const exactMatchTier = 2;
const prefixMatchTier = 1;
const substringMatchTier = 0;

export const shoppingProductSuggestionQuerySchema = z.strictObject({
  query: z.string().max(SHOPPING_PRODUCT_NAME_KEY_MAX_LENGTH).optional(),
});

export type ShoppingProductSuggestionQuery = z.infer<typeof shoppingProductSuggestionQuerySchema>;

export type ShoppingProductSuggestionCandidate = {
  readonly id: string;
  readonly name: string;
  readonly usageCount: number;
  readonly lastUsedAt: string | null;
  readonly archivedAt: string | null;
};

type RankedShoppingProduct<TProduct extends ShoppingProductSuggestionCandidate> = {
  readonly product: TProduct;
  readonly matchTier: number;
  readonly nameKey: string;
  readonly usageRecencyScore: number;
};

export function rankRememberedShoppingProducts<TProduct extends ShoppingProductSuggestionCandidate>(
  products: readonly TProduct[],
  query: string,
  rankedAt: Date,
): readonly TProduct[] {
  const queryKey = toShoppingComparisonKey(query);
  const rankedProducts: RankedShoppingProduct<TProduct>[] = [];

  for (const product of products) {
    if (product.archivedAt !== null) {
      continue;
    }

    const nameKey = toShoppingComparisonKey(product.name);
    const matchTier = getMatchTier(nameKey, queryKey);

    if (matchTier === null) {
      continue;
    }

    rankedProducts.push({
      product,
      matchTier,
      nameKey,
      usageRecencyScore: getUsageRecencyScore(product.usageCount, product.lastUsedAt, rankedAt),
    });
  }

  rankedProducts.sort(compareRankedShoppingProducts);

  return rankedProducts
    .slice(0, SHOPPING_PRODUCT_SUGGESTION_LIMIT)
    .map((rankedProduct) => rankedProduct.product);
}

export type InlineShoppingProductCompletion = {
  readonly productId: string;
  readonly fullName: string;
  readonly ghostSuffix: string;
};

export function getInlineShoppingProductCompletion(
  draftName: string,
  suggestions: readonly ShoppingProductSuggestionCandidate[],
): InlineShoppingProductCompletion | null {
  const queryKey = toShoppingComparisonKey(draftName);

  if (queryKey.length === 0) {
    return null;
  }

  for (const product of suggestions) {
    if (product.archivedAt !== null) {
      continue;
    }

    const nameKey = toShoppingComparisonKey(product.name);

    if (!nameKey.startsWith(queryKey) || nameKey.length <= queryKey.length) {
      continue;
    }

    if (!hasCaseInsensitiveDisplayPrefix(product.name, draftName)) {
      continue;
    }

    return {
      productId: product.id,
      fullName: product.name,
      ghostSuffix: product.name.slice(draftName.length),
    };
  }

  return null;
}

export function findRememberedShoppingProductIdByDraftName(
  draftName: string,
  suggestions: readonly ShoppingProductSuggestionCandidate[],
): string | null {
  const queryKey = toShoppingComparisonKey(draftName);

  if (queryKey.length === 0) {
    return null;
  }

  const match = suggestions.find(
    (product) => product.archivedAt === null && toShoppingComparisonKey(product.name) === queryKey,
  );

  return match === undefined ? null : match.id;
}

export function resolveShoppingProductAddition(input: {
  readonly selectedProductId: string | null;
  readonly draftName: string;
}): AddShoppingListItem | null {
  if (input.selectedProductId !== null) {
    return { productId: input.selectedProductId };
  }

  const parsedName = shoppingProductNameSchema.safeParse(input.draftName);

  if (!parsedName.success) {
    return null;
  }

  return { name: parsedName.data };
}

function hasCaseInsensitiveDisplayPrefix(name: string, prefix: string): boolean {
  if (prefix.length > name.length) {
    return false;
  }

  return name.slice(0, prefix.length).toLowerCase() === prefix.toLowerCase();
}

function getMatchTier(nameKey: string, queryKey: string): number | null {
  if (queryKey.length === 0) {
    return substringMatchTier;
  }

  if (nameKey === queryKey) {
    return exactMatchTier;
  }

  if (nameKey.startsWith(queryKey)) {
    return prefixMatchTier;
  }

  if (nameKey.includes(queryKey)) {
    return substringMatchTier;
  }

  return null;
}

function getUsageRecencyScore(
  usageCount: number,
  lastUsedAt: string | null,
  rankedAt: Date,
): number {
  const usedAt = parseInstant(lastUsedAt);

  if (usedAt === null || usageCount <= 0 || Number.isNaN(rankedAt.getTime())) {
    return 0;
  }

  const ageDays = Math.max(0, utcDayIndex(rankedAt) - utcDayIndex(usedAt));

  return Math.floor((usageCount * SHOPPING_PRODUCT_SUGGESTION_RECENCY_SCALE) / (1 + ageDays));
}

function compareRankedShoppingProducts(
  left: RankedShoppingProduct<ShoppingProductSuggestionCandidate>,
  right: RankedShoppingProduct<ShoppingProductSuggestionCandidate>,
): number {
  if (left.matchTier !== right.matchTier) {
    return right.matchTier - left.matchTier;
  }

  if (left.usageRecencyScore !== right.usageRecencyScore) {
    return right.usageRecencyScore - left.usageRecencyScore;
  }

  const recencyCompare = compareLastUsedAtDescending(
    left.product.lastUsedAt,
    right.product.lastUsedAt,
  );

  if (recencyCompare !== 0) {
    return recencyCompare;
  }

  const nameCompare = compareCodeUnits(left.nameKey, right.nameKey);

  if (nameCompare !== 0) {
    return nameCompare;
  }

  return compareCodeUnits(left.product.id, right.product.id);
}

function compareLastUsedAtDescending(left: string | null, right: string | null): number {
  const leftMillis = instantMillis(left);
  const rightMillis = instantMillis(right);

  if (leftMillis === null && rightMillis === null) {
    return 0;
  }

  if (leftMillis === null) {
    return 1;
  }

  if (rightMillis === null) {
    return -1;
  }

  return rightMillis - leftMillis;
}

function instantMillis(value: string | null): number | null {
  const parsedInstant = parseInstant(value);
  return parsedInstant === null ? null : parsedInstant.getTime();
}

function parseInstant(value: string | null): Date | null {
  if (value === null) {
    return null;
  }

  const parsedInstant = new Date(value);

  if (Number.isNaN(parsedInstant.getTime())) {
    return null;
  }

  return parsedInstant;
}

function utcDayIndex(instant: Date): number {
  return Math.floor(instant.getTime() / MILLISECONDS_PER_DAY);
}

function compareCodeUnits(left: string, right: string): number {
  if (left < right) {
    return -1;
  }

  if (left > right) {
    return 1;
  }

  return 0;
}
