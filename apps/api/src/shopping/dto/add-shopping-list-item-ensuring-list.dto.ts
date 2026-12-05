import { addShoppingListItemEnsuringListSchema } from '@nestra/contracts';
import { createZodDto } from 'nestjs-zod';

export class AddShoppingListItemEnsuringListDto extends createZodDto(
  addShoppingListItemEnsuringListSchema,
) {}
