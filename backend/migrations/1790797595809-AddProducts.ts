import { MigrationInterface, QueryRunner } from "typeorm";

export class AddProducts1790797595809 implements MigrationInterface {
    name = 'AddProducts1790797595809'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TYPE "public"."products_status_enum" AS ENUM('DRAFT', 'PUBLISHED', 'ARCHIVED')`);
        await queryRunner.query(`CREATE TABLE "products" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "coverMediaId" uuid, "status" "public"."products_status_enum" NOT NULL DEFAULT 'DRAFT', "featured" boolean NOT NULL DEFAULT false, "sortOrder" integer NOT NULL DEFAULT '0', "viewCount" integer NOT NULL DEFAULT '0', "clickCount" integer NOT NULL DEFAULT '0', "likeCount" integer NOT NULL DEFAULT '0', "createdAt" TIMESTAMP NOT NULL DEFAULT now(), "updatedAt" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "PK_0806c755e0aca124e67c0cf6d7d" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE TYPE "public"."product_translations_locale_enum" AS ENUM('vi', 'en')`);
        await queryRunner.query(`CREATE TABLE "product_translations" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "productId" uuid NOT NULL, "locale" "public"."product_translations_locale_enum" NOT NULL, "name" character varying NOT NULL, "slug" character varying NOT NULL, "shortDescription" text NOT NULL, "description" text NOT NULL, "seoTitle" character varying, "seoDescription" text, "createdAt" TIMESTAMP NOT NULL DEFAULT now(), "updatedAt" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "UQ_c8fdce846fe4f31642267565b25" UNIQUE ("locale", "slug"), CONSTRAINT "UQ_ae4cea9c9b7cb88016cc6674fcc" UNIQUE ("productId", "locale"), CONSTRAINT "PK_38feaa5884a6a0171d067cc9d15" PRIMARY KEY ("id"))`);
        await queryRunner.query(`ALTER TABLE "products" ADD CONSTRAINT "FK_aa2b6c77546e25674f145e4ab2a" FOREIGN KEY ("coverMediaId") REFERENCES "media"("id") ON DELETE SET NULL ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "product_translations" ADD CONSTRAINT "FK_397d78efed9161e89701dbc125d" FOREIGN KEY ("productId") REFERENCES "products"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "product_translations" DROP CONSTRAINT "FK_397d78efed9161e89701dbc125d"`);
        await queryRunner.query(`ALTER TABLE "products" DROP CONSTRAINT "FK_aa2b6c77546e25674f145e4ab2a"`);
        await queryRunner.query(`DROP TABLE "product_translations"`);
        await queryRunner.query(`DROP TYPE "public"."product_translations_locale_enum"`);
        await queryRunner.query(`DROP TABLE "products"`);
        await queryRunner.query(`DROP TYPE "public"."products_status_enum"`);
    }

}
