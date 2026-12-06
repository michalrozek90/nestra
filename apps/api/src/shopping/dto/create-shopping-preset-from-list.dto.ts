import { createShoppingPresetFromListSchema } from '@nestra/contracts';
import { createZodDto } from 'nestjs-zod';

export class CreateShoppingPresetFromListDto extends createZodDto(
  createShoppingPresetFromListSchema,
) {}
