import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddPickupAndDropoffLocationsToVehiclesAndBookings1797999703110
    implements MigrationInterface
{
    name = 'AddPickupAndDropoffLocationsToVehiclesAndBookings1797999703110';

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`
            ALTER TABLE "vehicles"
            ADD "pickupAddress" character varying(255)
        `);

        await queryRunner.query(`
            ALTER TABLE "vehicles"
            ADD "pickupLatitude" double precision
        `);

        await queryRunner.query(`
            ALTER TABLE "vehicles"
            ADD "pickupLongitude" double precision
        `);

        await queryRunner.query(`
            ALTER TABLE "bookings"
            ADD "pickupAddress" character varying(255)
        `);

        await queryRunner.query(`
            ALTER TABLE "bookings"
            ADD "pickupLatitude" double precision
        `);

        await queryRunner.query(`
            ALTER TABLE "bookings"
            ADD "pickupLongitude" double precision
        `);

        await queryRunner.query(`
            ALTER TABLE "bookings"
            ADD "dropoffAddress" character varying(255)
        `);

        await queryRunner.query(`
            ALTER TABLE "bookings"
            ADD "dropoffLatitude" double precision
        `);

        await queryRunner.query(`
            ALTER TABLE "bookings"
            ADD "dropoffLongitude" double precision
        `);

        await queryRunner.query(`
            UPDATE "bookings"
            SET "pickupAddress" = "pickupLocation",
                "dropoffAddress" = "dropOffLocation"
            WHERE "pickupAddress" IS NULL OR "dropoffAddress" IS NULL
        `);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`
            ALTER TABLE "bookings"
            DROP COLUMN "dropoffLongitude"
        `);

        await queryRunner.query(`
            ALTER TABLE "bookings"
            DROP COLUMN "dropoffLatitude"
        `);

        await queryRunner.query(`
            ALTER TABLE "bookings"
            DROP COLUMN "dropoffAddress"
        `);

        await queryRunner.query(`
            ALTER TABLE "bookings"
            DROP COLUMN "pickupLongitude"
        `);

        await queryRunner.query(`
            ALTER TABLE "bookings"
            DROP COLUMN "pickupLatitude"
        `);

        await queryRunner.query(`
            ALTER TABLE "bookings"
            DROP COLUMN "pickupAddress"
        `);

        await queryRunner.query(`
            ALTER TABLE "vehicles"
            DROP COLUMN "pickupLongitude"
        `);

        await queryRunner.query(`
            ALTER TABLE "vehicles"
            DROP COLUMN "pickupLatitude"
        `);

        await queryRunner.query(`
            ALTER TABLE "vehicles"
            DROP COLUMN "pickupAddress"
        `);
    }
}
