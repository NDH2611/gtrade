import { MigrationInterface, QueryRunner } from "typeorm";

export class AddProductStructuredFields1790881807070 implements MigrationInterface {
    name = 'AddProductStructuredFields1790881807070'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "product_translations" ADD "specifications" jsonb NOT NULL DEFAULT '{}'`);
        await queryRunner.query(`ALTER TABLE "product_translations" ADD "applications" jsonb NOT NULL DEFAULT '[]'`);
        await queryRunner.query(`ALTER TABLE "product_translations" ADD "features" jsonb NOT NULL DEFAULT '[]'`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "product_translations" DROP COLUMN "features"`);
        await queryRunner.query(`ALTER TABLE "product_translations" DROP COLUMN "applications"`);
        await queryRunner.query(`ALTER TABLE "product_translations" DROP COLUMN "specifications"`);
    }

}
