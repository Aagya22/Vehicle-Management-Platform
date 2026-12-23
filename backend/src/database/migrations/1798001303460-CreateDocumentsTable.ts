import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateDocumentsTable1798001303460 implements MigrationInterface {
    name = 'CreateDocumentsTable1798001303460';

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`
            CREATE TYPE "public"."documents_documenttype_enum" AS ENUM('CITIZENSHIP', 'DRIVING_LICENSE', 'VEHICLE_REGISTRATION', 'VEHICLE_OWNERSHIP_PROOF')
        `);

        await queryRunner.query(`
            CREATE TYPE "public"."documents_status_enum" AS ENUM('PENDING', 'APPROVED', 'REJECTED')
        `);

        await queryRunner.query(`
            CREATE TABLE "documents" (
                "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
                "userId" uuid NOT NULL,
                "vehicleId" uuid,
                "documentType" "public"."documents_documenttype_enum" NOT NULL,
                "storageProvider" character varying(32) NOT NULL,
                "storageKey" character varying(500) NOT NULL,
                "mimeType" character varying(100) NOT NULL,
                "fileSize" integer NOT NULL,
                "status" "public"."documents_status_enum" NOT NULL DEFAULT 'PENDING',
                "rejectionReason" text,
                "reviewedById" uuid,
                "reviewedAt" TIMESTAMP WITH TIME ZONE,
                "isDeleted" boolean NOT NULL DEFAULT false,
                "deletedAt" TIMESTAMP WITH TIME ZONE,
                "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                "updatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                CONSTRAINT "UQ_documents_storageKey" UNIQUE ("storageKey"),
                CONSTRAINT "CHK_documents_fileSize" CHECK ("fileSize" > 0 AND "fileSize" <= 5242880),
                CONSTRAINT "PK_documents_id" PRIMARY KEY ("id")
            )
        `);

        await queryRunner.query(`
            CREATE INDEX "IDX_documents_userId"
            ON "documents" ("userId")
        `);

        await queryRunner.query(`
            CREATE INDEX "IDX_documents_vehicleId"
            ON "documents" ("vehicleId")
        `);

        await queryRunner.query(`
            CREATE INDEX "IDX_documents_status"
            ON "documents" ("status")
        `);

        await queryRunner.query(`
            CREATE INDEX "IDX_documents_user_type_status"
            ON "documents" ("userId", "documentType", "status")
        `);

        await queryRunner.query(`
            CREATE INDEX "IDX_documents_vehicle_type_status"
            ON "documents" ("vehicleId", "documentType", "status")
        `);

        await queryRunner.query(`
            CREATE UNIQUE INDEX "UQ_documents_active_user_doc"
            ON "documents" ("userId", "documentType")
            WHERE "vehicleId" IS NULL AND "status" IN ('PENDING', 'APPROVED')
        `);

        await queryRunner.query(`
            CREATE UNIQUE INDEX "UQ_documents_active_vehicle_doc"
            ON "documents" ("userId", "vehicleId", "documentType")
            WHERE "vehicleId" IS NOT NULL AND "status" IN ('PENDING', 'APPROVED')
        `);

        await queryRunner.query(`
            ALTER TABLE "documents"
            ADD CONSTRAINT "FK_documents_userId_users_id"
            FOREIGN KEY ("userId")
            REFERENCES "users"("id")
            ON DELETE RESTRICT
            ON UPDATE NO ACTION
        `);

        await queryRunner.query(`
            ALTER TABLE "documents"
            ADD CONSTRAINT "FK_documents_vehicleId_vehicles_id"
            FOREIGN KEY ("vehicleId")
            REFERENCES "vehicles"("id")
            ON DELETE RESTRICT
            ON UPDATE NO ACTION
        `);

        await queryRunner.query(`
            ALTER TABLE "documents"
            ADD CONSTRAINT "FK_documents_reviewedById_users_id"
            FOREIGN KEY ("reviewedById")
            REFERENCES "users"("id")
            ON DELETE SET NULL
            ON UPDATE NO ACTION
        `);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`
            ALTER TABLE "documents"
            DROP CONSTRAINT "FK_documents_reviewedById_users_id"
        `);

        await queryRunner.query(`
            ALTER TABLE "documents"
            DROP CONSTRAINT "FK_documents_vehicleId_vehicles_id"
        `);

        await queryRunner.query(`
            ALTER TABLE "documents"
            DROP CONSTRAINT "FK_documents_userId_users_id"
        `);

        await queryRunner.query(`
            DROP INDEX "public"."UQ_documents_active_vehicle_doc"
        `);

        await queryRunner.query(`
            DROP INDEX "public"."UQ_documents_active_user_doc"
        `);

        await queryRunner.query(`
            DROP INDEX "public"."IDX_documents_vehicle_type_status"
        `);

        await queryRunner.query(`
            DROP INDEX "public"."IDX_documents_user_type_status"
        `);

        await queryRunner.query(`
            DROP INDEX "public"."IDX_documents_status"
        `);

        await queryRunner.query(`
            DROP INDEX "public"."IDX_documents_vehicleId"
        `);

        await queryRunner.query(`
            DROP INDEX "public"."IDX_documents_userId"
        `);

        await queryRunner.query(`
            DROP TABLE "documents"
        `);

        await queryRunner.query(`
            DROP TYPE "public"."documents_status_enum"
        `);

        await queryRunner.query(`
            DROP TYPE "public"."documents_documenttype_enum"
        `);
    }
}
