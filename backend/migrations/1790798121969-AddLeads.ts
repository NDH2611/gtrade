import { MigrationInterface, QueryRunner } from "typeorm";

export class AddLeads1790798121969 implements MigrationInterface {
    name = 'AddLeads1790798121969'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TYPE "public"."leads_status_enum" AS ENUM('NEW', 'CONTACTED', 'QUALIFIED', 'CLOSED', 'SPAM')`);
        await queryRunner.query(`CREATE TABLE "leads" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "name" character varying NOT NULL, "company" character varying, "email" character varying NOT NULL, "phone" character varying, "country" character varying, "message" text, "source" character varying, "productId" uuid, "status" "public"."leads_status_enum" NOT NULL DEFAULT 'NEW', "createdAt" TIMESTAMP NOT NULL DEFAULT now(), "updatedAt" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "PK_cd102ed7a9a4ca7d4d8bfeba406" PRIMARY KEY ("id"))`);
        await queryRunner.query(`ALTER TABLE "leads" ADD CONSTRAINT "FK_3191baca483bdb9505cf2643937" FOREIGN KEY ("productId") REFERENCES "products"("id") ON DELETE SET NULL ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "leads" DROP CONSTRAINT "FK_3191baca483bdb9505cf2643937"`);
        await queryRunner.query(`DROP TABLE "leads"`);
        await queryRunner.query(`DROP TYPE "public"."leads_status_enum"`);
    }

}
