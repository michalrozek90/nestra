import { apiErrorResponseSchema } from '@nestra/contracts';
import { isAxiosError } from 'axios';

export function catalogSaveErrorKey(error: unknown): 'nameTaken' | 'saveError' {
  if (!isAxiosError(error)) {
    return 'saveError';
  }

  const parsedError = apiErrorResponseSchema.safeParse(error.response?.data);
  if (
    parsedError.success &&
    (parsedError.data.errorCode === 'SHOPPING_CATEGORY_NAME_ALREADY_EXISTS' ||
      parsedError.data.errorCode === 'SHOPPING_PRODUCT_NAME_ALREADY_EXISTS')
  ) {
    return 'nameTaken';
  }

  return 'saveError';
}
