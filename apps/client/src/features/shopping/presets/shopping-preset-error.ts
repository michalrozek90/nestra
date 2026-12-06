import { apiErrorResponseSchema, type ApiErrorCode } from '@nestra/contracts';
import { isAxiosError } from 'axios';

export type ShoppingPresetErrorTranslationKey =
  | 'errors.presetNotFound'
  | 'errors.listNotFound'
  | 'errors.presetLimitReached'
  | 'errors.presetEntryLimitReached'
  | 'errors.listTooLargeForPreset'
  | 'errors.validationFailed'
  | 'errors.serviceUnavailable'
  | 'errors.unexpected';

export function getShoppingPresetErrorTranslationKey(
  error: unknown,
): ShoppingPresetErrorTranslationKey {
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

function translationKeyForErrorCode(errorCode: ApiErrorCode): ShoppingPresetErrorTranslationKey {
  switch (errorCode) {
    case 'SHOPPING_PRESET_NOT_FOUND':
      return 'errors.presetNotFound';
    case 'SHOPPING_LIST_NOT_FOUND':
      return 'errors.listNotFound';
    case 'SHOPPING_PRESET_LIMIT_REACHED':
      return 'errors.presetLimitReached';
    case 'SHOPPING_PRESET_ENTRY_LIMIT_REACHED':
      return 'errors.presetEntryLimitReached';
    case 'VALIDATION_FAILED':
      return 'errors.validationFailed';
    case 'SERVICE_UNAVAILABLE':
      return 'errors.serviceUnavailable';
    default:
      return 'errors.unexpected';
  }
}
