
import {
  MigrationInterface,
  QueryRunner,
} from "typeorm";

export class CreateSiteContents1795000000000
  implements MigrationInterface
{
  name = "CreateSiteContents1795000000000";

  public async up(
    queryRunner: QueryRunner,
  ): Promise<void> {
    await queryRunner.query(`
      CREATE TYPE "site_content_locale_enum"
      AS ENUM ('vi', 'en')
    `);

    await queryRunner.query(`
      CREATE TABLE "site_contents" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "page_key" varchar(60) NOT NULL,
        "section_key" varchar(60) NOT NULL,
        "locale" "site_content_locale_enum" NOT NULL,
        "draft" jsonb NOT NULL DEFAULT '{}'::jsonb,
        "published" jsonb,
        "published_at" timestamptz,
        "created_at" timestamptz NOT NULL DEFAULT now(),
        "updated_at" timestamptz NOT NULL DEFAULT now(),
        CONSTRAINT "PK_site_contents"
          PRIMARY KEY ("id")
      )
    `);

    await queryRunner.query(`
      CREATE UNIQUE INDEX
      "UQ_site_contents_page_section_locale"
      ON "site_contents"
      ("page_key", "section_key", "locale")
    `);
  }

  public async down(
    queryRunner: QueryRunner,
  ): Promise<void> {
    await queryRunner.query(`
      DROP TABLE "site_contents"
    `);

    await queryRunner.query(`
      DROP TYPE "site_content_locale_enum"
    `);
  }
}
