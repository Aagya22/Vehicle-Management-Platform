import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateReviewsTable1798800000000 implements MigrationInterface {
    name = 'CreateReviewsTable1798800000000';

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`
            CREATE TABLE "reviews" (
                "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
                "bookingId" uuid NOT NULL,
                "vehicleId" uuid NOT NULL,
                "customerId" uuid NOT NULL,
                "rating" smallint NOT NULL,
                "comment" text,
                "isHidden" boolean NOT NULL DEFAULT false,
                "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                "updatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                CONSTRAINT "PK_reviews_id" PRIMARY KEY ("id"),
                CONSTRAINT "UQ_reviews_bookingId" UNIQUE ("bookingId"),
                CONSTRAINT "CHK_reviews_rating" CHECK ("rating" BETWEEN 1 AND 5)
            )
        `);

        await queryRunner.query(`
            CREATE INDEX "IDX_reviews_vehicle_visibility_createdAt"
            ON "reviews" ("vehicleId", "isHidden", "createdAt")
        `);
        await queryRunner.query(`
            CREATE INDEX "IDX_reviews_customer_createdAt"
            ON "reviews" ("customerId", "createdAt")
        `);

        await queryRunner.query(`
            ALTER TABLE "reviews"
            ADD CONSTRAINT "FK_reviews_bookingId_bookings_id"
            FOREIGN KEY ("bookingId")
            REFERENCES "bookings"("id")
            ON DELETE RESTRICT
            ON UPDATE NO ACTION
        `);
        await queryRunner.query(`
            ALTER TABLE "reviews"
            ADD CONSTRAINT "FK_reviews_vehicleId_vehicles_id"
            FOREIGN KEY ("vehicleId")
            REFERENCES "vehicles"("id")
            ON DELETE RESTRICT
            ON UPDATE NO ACTION
        `);
        await queryRunner.query(`
            ALTER TABLE "reviews"
            ADD CONSTRAINT "FK_reviews_customerId_users_id"
            FOREIGN KEY ("customerId")
            REFERENCES "users"("id")
            ON DELETE RESTRICT
            ON UPDATE NO ACTION
        `);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`DROP TABLE "reviews"`);
    }
}
