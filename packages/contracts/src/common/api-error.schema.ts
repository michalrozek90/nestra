import { z } from 'zod';

export const API_ERROR_CODES = [
  'VALIDATION_FAILED',
  'AUTH_INVALID_CREDENTIALS',
  'AUTH_ACCESS_TOKEN_INVALID',
  'AUTH_REFRESH_TOKEN_INVALID',
  'AUTH_SESSION_EXPIRED',
  'AUTH_EMAIL_ALREADY_REGISTERED',
  'AUTH_EXTERNAL_IDENTITY_ALREADY_LINKED',
  'AUTH_EXTERNAL_IDENTITY_CONFLICT',
  'AUTH_GOOGLE_UNAVAILABLE',
  'AUTH_GOOGLE_CANCELLED',
  'AUTH_GOOGLE_PROVIDER_ERROR',
  'AUTH_GOOGLE_RESPONSE_INVALID',
  'AUTH_GOOGLE_HANDOFF_INVALID',
  'AUTH_GOOGLE_HANDOFF_EXPIRED',
  'AUTH_GOOGLE_HANDOFF_ALREADY_USED',
  'AUTH_GOOGLE_EMAIL_UNVERIFIED',
  'AUTH_GOOGLE_EMAIL_MISMATCH',
  'AUTH_ACCOUNT_LINK_REQUIRED',
  'AUTH_REAUTHENTICATION_FAILED',
  'ROUTE_NOT_FOUND',
  'NOTE_NOT_FOUND',
  'NOTE_NOT_TRASHED',
  'SHOPPING_CATEGORY_BUILT_IN',
  'SHOPPING_CATEGORY_NAME_ALREADY_EXISTS',
  'SHOPPING_CATEGORY_NOT_FOUND',
  'SHOPPING_PRODUCT_NAME_ALREADY_EXISTS',
  'SHOPPING_PRODUCT_NOT_FOUND',
  'SHOPPING_LIST_ITEM_LIMIT_REACHED',
  'SHOPPING_LIST_NOT_FOUND',
  'SHOPPING_LIST_ITEM_NOT_FOUND',
  'SHOPPING_LIST_QUANTITY_EXCEEDED',
  'SHOPPING_LIST_ORDER_NOT_MANUAL',
  'SHOPPING_STORE_PROFILE_NOT_FOUND',
  'SHOPPING_PRESET_LIMIT_REACHED',
  'SHOPPING_PRESET_ENTRY_LIMIT_REACHED',
  'SHOPPING_PRESET_NOT_FOUND',
  'INTERNAL_SERVER_ERROR',
  'SERVICE_UNAVAILABLE',
] as const;

export const apiErrorCodeSchema = z.enum(API_ERROR_CODES);

export const validationIssueSchema = z.strictObject({
  fieldPath: z.string(),
  errorCode: z.string(),
});

export const apiErrorResponseSchema = z.strictObject({
  statusCode: z.number().int().min(400).max(599),
  errorCode: apiErrorCodeSchema,
  message: z.string().min(1),
  validationIssues: z.array(validationIssueSchema).readonly().optional(),
  requestPath: z.string().min(1),
  requestId: z.uuid().optional(),
  timestamp: z.iso.datetime(),
});

export type ApiErrorCode = z.infer<typeof apiErrorCodeSchema>;
export type ValidationIssue = z.infer<typeof validationIssueSchema>;
export type ApiErrorResponse = z.infer<typeof apiErrorResponseSchema>;
