
import {
  MigrationInterface,
  QueryRunner,
} from "typeorm";

export class AddSiteContentHistory1795000000001
  implements MigrationInterface
{
  name = "AddSiteContentHistory1795000000001";

  public async up(
    queryRunner: QueryRunner,
  ): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE "site_contents"
      ADD COLUMN "history" jsonb
      NOT NULL DEFAULT '[]'::jsonb
    `);
  }

  public async down(
    queryRunner: QueryRunner,
  ): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE "site_contents"
      DROP COLUMN "history"
    `);
  }
}
