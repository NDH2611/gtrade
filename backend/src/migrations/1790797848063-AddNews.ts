import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddNews1790797848063 implements MigrationInterface {
  name = 'AddNews1790797848063';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`CREATE TYPE "news_status_enum" AS ENUM ('DRAFT', 'PUBLISHED', 'ARCHIVED')`);
    await queryRunner.query(`CREATE TYPE "news_translations_locale_enum" AS ENUM ('vi', 'en')`);
    await queryRunner.query(`CREATE TABLE "news" (
  "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
  "coverMediaId" uuid,
  "status" "news_status_enum" NOT NULL DEFAULT 'DRAFT',
  "featured" boolean NOT NULL DEFAULT false,
  "publishedAt" timestamp with time zone,
  "createdAt" timestamp NOT NULL DEFAULT now(),
  "updatedAt" timestamp NOT NULL DEFAULT now(),
  CONSTRAINT "PK_39a43dfcb6007180f04aff2357e" PRIMARY KEY ("id")
)`);
    await queryRunner.query(`CREATE TABLE "news_translations" (
  "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
  "newsId" uuid NOT NULL,
  "locale" "news_translations_locale_enum" NOT NULL,
  "title" character varying NOT NULL,
  "slug" character varying NOT NULL,
  "excerpt" text NOT NULL,
  "content" text NOT NULL,
  "seoTitle" character varying,
  "seoDescription" text,
  "createdAt" timestamp NOT NULL DEFAULT now(),
  "updatedAt" timestamp NOT NULL DEFAULT now(),
  CONSTRAINT "UQ_589f7afb850bbbfb381d2473bf2" UNIQUE ("locale", "slug"),
  CONSTRAINT "UQ_61d66ec2f70db536bbabf07a1da" UNIQUE ("newsId", "locale"),
  CONSTRAINT "PK_aa28099d8337dedcf1fb7537bbc" PRIMARY KEY ("id")
)`);
    await queryRunner.query(`ALTER TABLE "news" ADD CONSTRAINT "FK_d622b11e13e0c3728fc00628ebf" FOREIGN KEY ("coverMediaId") REFERENCES "media"("id") ON DELETE SET NULL`);
    await queryRunner.query(`ALTER TABLE "news_translations" ADD CONSTRAINT "FK_ca59c8d30f65353cd1cbec37c1c" FOREIGN KEY ("newsId") REFERENCES "news"("id") ON DELETE CASCADE`);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE "news_translations"`);
    await queryRunner.query(`DROP TABLE "news"`);
    await queryRunner.query(`DROP TYPE "news_translations_locale_enum"`);
    await queryRunner.query(`DROP TYPE "news_status_enum"`);
  }
}
