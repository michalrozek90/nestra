import {
  createShoppingCategorySchema,
  createShoppingProductSchema,
  shoppingCategoryListSchema,
  shoppingCategorySchema,
  shoppingProductListSchema,
  shoppingProductSchema,
  updateShoppingCategorySchema,
  updateShoppingProductSchema,
  type ShoppingCategory,
  type ShoppingCategoryList,
  type ShoppingProduct,
  type ShoppingProductList,
} from '@nestra/contracts';

import { apiClient } from '@/infrastructure/api/api-client';

export type CatalogSnapshot = {
  readonly categories: ShoppingCategoryList;
  readonly products: ShoppingProductList;
};

export type CatalogCommand =
  | { readonly kind: 'create-category'; readonly name: string }
  | { readonly kind: 'rename-category'; readonly categoryId: string; readonly name: string }
  | { readonly kind: 'delete-category'; readonly categoryId: string }
  | { readonly kind: 'create-product'; readonly name: string; readonly categoryId: string }
  | { readonly kind: 'rename-product'; readonly productId: string; readonly name: string }
  | {
      readonly kind: 'recategorize-product';
      readonly productId: string;
      readonly categoryId: string;
    }
  | { readonly kind: 'archive-product'; readonly productId: string };

export type CatalogChange =
  | { readonly kind: 'category-saved'; readonly category: ShoppingCategory }
  | { readonly kind: 'category-deleted'; readonly categoryId: string }
  | { readonly kind: 'product-saved'; readonly product: ShoppingProduct }
  | { readonly kind: 'product-archived'; readonly productId: string };

export async function fetchShoppingCatalog(signal: AbortSignal): Promise<CatalogSnapshot> {
  const [categoriesResponse, productsResponse] = await Promise.all([
    apiClient.get<unknown>('/shopping/categories', { signal }),
    apiClient.get<unknown>('/shopping/products', { signal }),
  ]);

  return {
    categories: shoppingCategoryListSchema.parse(categoriesResponse.data),
    products: shoppingProductListSchema.parse(productsResponse.data),
  };
}

export async function saveShoppingCatalog(command: CatalogCommand): Promise<CatalogChange> {
  switch (command.kind) {
    case 'create-category': {
      const payload = createShoppingCategorySchema.parse({ name: command.name });
      const response = await apiClient.post<unknown>('/shopping/categories', payload);
      return { kind: 'category-saved', category: shoppingCategorySchema.parse(response.data) };
    }
    case 'rename-category': {
      const payload = updateShoppingCategorySchema.parse({ name: command.name });
      const response = await apiClient.patch<unknown>(
        `/shopping/categories/${command.categoryId}`,
        payload,
      );
      return { kind: 'category-saved', category: shoppingCategorySchema.parse(response.data) };
    }
    case 'delete-category':
      await apiClient.delete(`/shopping/categories/${command.categoryId}`);
      return { kind: 'category-deleted', categoryId: command.categoryId };
    case 'create-product': {
      const payload = createShoppingProductSchema.parse({
        name: command.name,
        categoryId: command.categoryId,
      });
      const response = await apiClient.post<unknown>('/shopping/products', payload);
      return { kind: 'product-saved', product: shoppingProductSchema.parse(response.data) };
    }
    case 'rename-product': {
      const payload = updateShoppingProductSchema.parse({ name: command.name });
      const response = await apiClient.patch<unknown>(
        `/shopping/products/${command.productId}`,
        payload,
      );
      return { kind: 'product-saved', product: shoppingProductSchema.parse(response.data) };
    }
    case 'recategorize-product': {
      const payload = updateShoppingProductSchema.parse({ categoryId: command.categoryId });
      const response = await apiClient.patch<unknown>(
        `/shopping/products/${command.productId}`,
        payload,
      );
      return { kind: 'product-saved', product: shoppingProductSchema.parse(response.data) };
    }
    case 'archive-product': {
      const response = await apiClient.delete<unknown>(`/shopping/products/${command.productId}`);
      const product = shoppingProductSchema.parse(response.data);
      return { kind: 'product-archived', productId: product.id };
    }
  }
}
