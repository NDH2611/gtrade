
import { MigrationInterface, QueryRunner } from 'typeorm';

export class AlignLeadColumns1790881807071
  implements MigrationInterface
{
  name = 'AlignLeadColumns1790881807071';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE "leads"
        ALTER COLUMN "name" TYPE varchar(150),
        ALTER COLUMN "company" TYPE varchar(200),
        ALTER COLUMN "email" TYPE varchar(255),
        ALTER COLUMN "phone" TYPE varchar(50),
        ALTER COLUMN "country" TYPE varchar(100),
        ALTER COLUMN "source" TYPE varchar(100),
        ALTER COLUMN "message" SET NOT NULL
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE "leads"
        ALTER COLUMN "name" TYPE varchar,
        ALTER COLUMN "company" TYPE varchar,
        ALTER COLUMN "email" TYPE varchar,
        ALTER COLUMN "phone" TYPE varchar,
        ALTER COLUMN "country" TYPE varchar,
        ALTER COLUMN "source" TYPE varchar,
        ALTER COLUMN "message" DROP NOT NULL
    `);
  }
}
