import type { MigrationInterface, QueryRunner } from 'typeorm';

export class AddShoppingListSortMode1786017600000 implements MigrationInterface {
  readonly name = 'AddShoppingListSortMode1786017600000';

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE shopping_lists
      ADD COLUMN sort_mode varchar(20) NOT NULL DEFAULT 'store_profile',
      ADD CONSTRAINT shopping_lists_sort_mode_check
        CHECK (sort_mode IN ('store_profile', 'manual'))
    `);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE shopping_lists
      DROP CONSTRAINT shopping_lists_sort_mode_check,
      DROP COLUMN sort_mode
    `);
  }
}
