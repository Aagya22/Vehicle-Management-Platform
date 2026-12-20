
import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddProfilePictureFields1797800000000
  implements MigrationInterface
{
  name = 'AddProfilePictureFields1797800000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "users" ADD "profilePictureUrl" character varying`,
    );

    await queryRunner.query(
      `ALTER TABLE "users" ADD "profilePicturePublicId" character varying`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "users" DROP COLUMN "profilePicturePublicId"`,
    );

    await queryRunner.query(
      `ALTER TABLE "users" DROP COLUMN "profilePictureUrl"`,
    );
  }
}
