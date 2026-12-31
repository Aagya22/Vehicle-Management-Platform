import { MigrationInterface, QueryRunner } from 'typeorm';

export class ExtendBookingLifecycleStatuses1798720000000
    implements MigrationInterface
{
    name = 'ExtendBookingLifecycleStatuses1798720000000';

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`
            ALTER TYPE "public"."bookings_status_enum" ADD VALUE 'ACTIVE'
        `);
        await queryRunner.query(`
            ALTER TYPE "public"."bookings_status_enum" ADD VALUE 'COMPLETED'
        `);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        const rows: Array<{ exists: boolean }> = await queryRunner.query(`
            SELECT EXISTS (
                SELECT 1
                FROM "bookings"
                WHERE "status" IN ('ACTIVE', 'COMPLETED')
            ) AS "exists"
        `);

        if (rows[0].exists) {
            throw new Error(
                'Rollback blocked: bookings still use ACTIVE or COMPLETED status.',
            );
        }

        await queryRunner.query(`
            ALTER TYPE "public"."bookings_status_enum"
            RENAME TO "bookings_status_enum_old"
        `);

        await queryRunner.query(`
            CREATE TYPE "public"."bookings_status_enum" AS ENUM(
                'PENDING',
                'CONFIRMED',
                'REJECTED',
                'CANCELLED'
            )
        `);

        await queryRunner.query(`
            ALTER TABLE "bookings"
            ALTER COLUMN "status"
            TYPE "public"."bookings_status_enum"
            USING ("status"::text::"public"."bookings_status_enum")
        `);

        await queryRunner.query(`
            DROP TYPE "public"."bookings_status_enum_old"
        `);
    }
}
