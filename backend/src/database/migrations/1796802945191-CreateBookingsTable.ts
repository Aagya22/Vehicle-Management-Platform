import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateBookingsTable1796802945191 implements MigrationInterface {
    name = 'CreateBookingsTable1796802945191';

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`
            CREATE TYPE "public"."bookings_status_enum" AS ENUM('PENDING', 'CONFIRMED', 'REJECTED', 'CANCELLED')
        `);

        await queryRunner.query(`
            CREATE TABLE "bookings" (
                "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
                "customerId" uuid NOT NULL,
                "vehicleId" uuid NOT NULL,
                "pickupLocation" character varying(255) NOT NULL,
                "dropOffLocation" character varying(255) NOT NULL,
                "pickupDateTime" TIMESTAMP WITH TIME ZONE NOT NULL,
                "returnDateTime" TIMESTAMP WITH TIME ZONE NOT NULL,
                "status" "public"."bookings_status_enum" NOT NULL DEFAULT 'PENDING',
                "dailyPriceSnapshot" numeric(12,2) NOT NULL,
                "totalDays" integer NOT NULL,
                "totalPrice" numeric(12,2) NOT NULL,
                "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                "updatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                CONSTRAINT "CHK_bookings_date_range" CHECK ("pickupDateTime" < "returnDateTime"),
                CONSTRAINT "CHK_bookings_total_days" CHECK ("totalDays" >= 1),
                CONSTRAINT "CHK_bookings_total_price" CHECK ("totalPrice" >= 0),
                CONSTRAINT "PK_bookings_id" PRIMARY KEY ("id")
            )
        `);

        await queryRunner.query(`
            CREATE INDEX "IDX_bookings_customerId"
            ON "bookings" ("customerId")
        `);

        await queryRunner.query(`
            CREATE INDEX "IDX_bookings_vehicleId"
            ON "bookings" ("vehicleId")
        `);

        await queryRunner.query(`
            CREATE INDEX "IDX_bookings_status"
            ON "bookings" ("status")
        `);

        await queryRunner.query(`
            CREATE INDEX "IDX_bookings_vehicle_availability"
            ON "bookings" ("vehicleId", "status", "pickupDateTime", "returnDateTime")
        `);

        await queryRunner.query(`
            ALTER TABLE "bookings"
            ADD CONSTRAINT "FK_bookings_customerId_users_id"
            FOREIGN KEY ("customerId")
            REFERENCES "users"("id")
            ON DELETE RESTRICT
            ON UPDATE NO ACTION
        `);

        await queryRunner.query(`
            ALTER TABLE "bookings"
            ADD CONSTRAINT "FK_bookings_vehicleId_vehicles_id"
            FOREIGN KEY ("vehicleId")
            REFERENCES "vehicles"("id")
            ON DELETE RESTRICT
            ON UPDATE NO ACTION
        `);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`
            ALTER TABLE "bookings"
            DROP CONSTRAINT "FK_bookings_vehicleId_vehicles_id"
        `);

        await queryRunner.query(`
            ALTER TABLE "bookings"
            DROP CONSTRAINT "FK_bookings_customerId_users_id"
        `);

        await queryRunner.query(`
            DROP INDEX "public"."IDX_bookings_vehicle_availability"
        `);

        await queryRunner.query(`
            DROP INDEX "public"."IDX_bookings_status"
        `);

        await queryRunner.query(`
            DROP INDEX "public"."IDX_bookings_vehicleId"
        `);

        await queryRunner.query(`
            DROP INDEX "public"."IDX_bookings_customerId"
        `);

        await queryRunner.query(`
            DROP TABLE "bookings"
        `);

        await queryRunner.query(`
            DROP TYPE "public"."bookings_status_enum"
        `);
    }
}
