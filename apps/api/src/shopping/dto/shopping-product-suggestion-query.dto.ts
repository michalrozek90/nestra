import { shoppingProductSuggestionQuerySchema } from '@nestra/contracts';
import { createZodDto } from 'nestjs-zod';

export class ShoppingProductSuggestionQueryDto extends createZodDto(
  shoppingProductSuggestionQuerySchema,
) {}
