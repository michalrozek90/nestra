import { replaceShoppingListOrderSchema } from '@nestra/contracts';
import { createZodDto } from 'nestjs-zod';

export class ReplaceShoppingListOrderDto extends createZodDto(replaceShoppingListOrderSchema) {}
