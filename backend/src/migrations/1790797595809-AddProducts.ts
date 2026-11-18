import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddProducts1790797595809 implements MigrationInterface {
  name = 'AddProducts1790797595809';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`CREATE TYPE "products_status_enum" AS ENUM ('DRAFT', 'PUBLISHED', 'ARCHIVED')`);
    await queryRunner.query(`CREATE TYPE "product_translations_locale_enum" AS ENUM ('vi', 'en')`);
    await queryRunner.query(`CREATE TABLE "products" (
  "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
  "coverMediaId" uuid,
  "status" "products_status_enum" NOT NULL DEFAULT 'DRAFT',
  "featured" boolean NOT NULL DEFAULT false,
  "sortOrder" integer NOT NULL DEFAULT 0,
  "viewCount" integer NOT NULL DEFAULT 0,
  "clickCount" integer NOT NULL DEFAULT 0,
  "likeCount" integer NOT NULL DEFAULT 0,
  "createdAt" timestamp NOT NULL DEFAULT now(),
  "updatedAt" timestamp NOT NULL DEFAULT now(),
  CONSTRAINT "PK_0806c755e0aca124e67c0cf6d7d" PRIMARY KEY ("id")
)`);
    await queryRunner.query(`CREATE TABLE "product_translations" (
  "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
  "productId" uuid NOT NULL,
  "locale" "product_translations_locale_enum" NOT NULL,
  "name" character varying NOT NULL,
  "slug" character varying NOT NULL,
  "shortDescription" text NOT NULL,
  "description" text NOT NULL,
  "seoTitle" character varying,
  "seoDescription" text,
  "createdAt" timestamp NOT NULL DEFAULT now(),
  "updatedAt" timestamp NOT NULL DEFAULT now(),
  CONSTRAINT "UQ_ae4cea9c9b7cb88016cc6674fcc" UNIQUE ("productId", "locale"),
  CONSTRAINT "UQ_c8fdce846fe4f31642267565b25" UNIQUE ("locale", "slug"),
  CONSTRAINT "PK_38feaa5884a6a0171d067cc9d15" PRIMARY KEY ("id")
)`);
    await queryRunner.query(`ALTER TABLE "products" ADD CONSTRAINT "FK_aa2b6c77546e25674f145e4ab2a" FOREIGN KEY ("coverMediaId") REFERENCES "media"("id") ON DELETE SET NULL`);
    await queryRunner.query(`ALTER TABLE "product_translations" ADD CONSTRAINT "FK_397d78efed9161e89701dbc125d" FOREIGN KEY ("productId") REFERENCES "products"("id") ON DELETE CASCADE`);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE "product_translations"`);
    await queryRunner.query(`DROP TABLE "products"`);
    await queryRunner.query(`DROP TYPE "product_translations_locale_enum"`);
    await queryRunner.query(`DROP TYPE "products_status_enum"`);
  }
}
