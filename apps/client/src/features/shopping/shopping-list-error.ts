import { apiErrorResponseSchema, type ApiErrorCode } from '@nestra/contracts';
import { isAxiosError } from 'axios';

export type ShoppingListErrorTranslationKey =
  | 'errors.listNotFound'
  | 'errors.itemNotFound'
  | 'errors.quantityExceeded'
  | 'errors.validationFailed'
  | 'errors.serviceUnavailable'
  | 'errors.unexpected';

export function getShoppingListErrorTranslationKey(
  error: unknown,
): ShoppingListErrorTranslationKey {
  if (!isAxiosError(error)) {
    return 'errors.unexpected';
  }

  if (!error.response) {
    return 'errors.serviceUnavailable';
  }

  const parsedError = apiErrorResponseSchema.safeParse(error.response.data);

  if (!parsedError.success) {
    return 'errors.unexpected';
  }

  return translationKeyForErrorCode(parsedError.data.errorCode);
}

function translationKeyForErrorCode(errorCode: ApiErrorCode): ShoppingListErrorTranslationKey {
  switch (errorCode) {
    case 'SHOPPING_LIST_NOT_FOUND':
      return 'errors.listNotFound';
    case 'SHOPPING_LIST_ITEM_NOT_FOUND':
      return 'errors.itemNotFound';
    case 'SHOPPING_LIST_QUANTITY_EXCEEDED':
      return 'errors.quantityExceeded';
    case 'VALIDATION_FAILED':
      return 'errors.validationFailed';
    case 'SERVICE_UNAVAILABLE':
      return 'errors.serviceUnavailable';
    case 'AUTH_ACCESS_TOKEN_INVALID':
    case 'AUTH_ACCOUNT_LINK_REQUIRED':
    case 'AUTH_EMAIL_ALREADY_REGISTERED':
    case 'AUTH_EXTERNAL_IDENTITY_ALREADY_LINKED':
    case 'AUTH_EXTERNAL_IDENTITY_CONFLICT':
    case 'AUTH_GOOGLE_CANCELLED':
    case 'AUTH_GOOGLE_EMAIL_MISMATCH':
    case 'AUTH_GOOGLE_EMAIL_UNVERIFIED':
    case 'AUTH_GOOGLE_HANDOFF_ALREADY_USED':
    case 'AUTH_GOOGLE_HANDOFF_EXPIRED':
    case 'AUTH_GOOGLE_HANDOFF_INVALID':
    case 'AUTH_GOOGLE_PROVIDER_ERROR':
    case 'AUTH_GOOGLE_RESPONSE_INVALID':
    case 'AUTH_GOOGLE_UNAVAILABLE':
    case 'AUTH_INVALID_CREDENTIALS':
    case 'AUTH_REAUTHENTICATION_FAILED':
    case 'AUTH_REFRESH_TOKEN_INVALID':
    case 'AUTH_SESSION_EXPIRED':
    case 'INTERNAL_SERVER_ERROR':
    case 'NOTE_NOT_FOUND':
    case 'NOTE_NOT_TRASHED':
    case 'ROUTE_NOT_FOUND':
    case 'SHOPPING_CATEGORY_BUILT_IN':
    case 'SHOPPING_CATEGORY_NAME_ALREADY_EXISTS':
    case 'SHOPPING_CATEGORY_NOT_FOUND':
    case 'SHOPPING_LIST_ITEM_LIMIT_REACHED':
    case 'SHOPPING_LIST_ORDER_NOT_MANUAL':
    case 'SHOPPING_PRESET_ENTRY_LIMIT_REACHED':
    case 'SHOPPING_PRESET_LIMIT_REACHED':
    case 'SHOPPING_PRESET_NOT_FOUND':
    case 'SHOPPING_PRODUCT_NAME_ALREADY_EXISTS':
    case 'SHOPPING_PRODUCT_NOT_FOUND':
    case 'SHOPPING_STORE_PROFILE_NOT_FOUND':
      return 'errors.unexpected';
  }
}
