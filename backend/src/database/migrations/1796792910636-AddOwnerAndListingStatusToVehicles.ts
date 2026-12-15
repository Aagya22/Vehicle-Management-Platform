import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddOwnerAndListingStatusToVehicles1796792910636
    implements MigrationInterface
{
    name = 'AddOwnerAndListingStatusToVehicles1796792910636';

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`
            CREATE TYPE "public"."vehicles_status_enum" AS ENUM('PENDING', 'APPROVED', 'REJECTED')
        `);

        await queryRunner.query(`
            ALTER TABLE "vehicles"
            ADD "status" "public"."vehicles_status_enum" NOT NULL DEFAULT 'APPROVED'
        `);

        await queryRunner.query(`
            ALTER TABLE "vehicles"
            ALTER COLUMN "status" SET DEFAULT 'PENDING'
        `);

        await queryRunner.query(`
            ALTER TABLE "vehicles"
            ADD "isActive" boolean NOT NULL DEFAULT true
        `);

        await queryRunner.query(`
            ALTER TABLE "vehicles"
            ADD "ownerId" uuid
        `);

        await queryRunner.query(`
            CREATE INDEX "IDX_vehicles_ownerId"
            ON "vehicles" ("ownerId")
        `);

        await queryRunner.query(`
            ALTER TABLE "vehicles"
            ADD CONSTRAINT "FK_vehicles_ownerId_users_id"
            FOREIGN KEY ("ownerId")
            REFERENCES "users"("id")
            ON DELETE CASCADE
            ON UPDATE NO ACTION
        `);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`
            ALTER TABLE "vehicles"
            DROP CONSTRAINT "FK_vehicles_ownerId_users_id"
        `);

        await queryRunner.query(`
            DROP INDEX "public"."IDX_vehicles_ownerId"
        `);

        await queryRunner.query(`
            ALTER TABLE "vehicles"
            DROP COLUMN "ownerId"
        `);

        await queryRunner.query(`
            ALTER TABLE "vehicles"
            DROP COLUMN "isActive"
        `);

        await queryRunner.query(`
            ALTER TABLE "vehicles"
            DROP COLUMN "status"
        `);

        await queryRunner.query(`
            DROP TYPE "public"."vehicles_status_enum"
        `);
    }
}
