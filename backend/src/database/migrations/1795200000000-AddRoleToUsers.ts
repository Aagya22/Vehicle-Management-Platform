import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddRoleToUsers1795200000000
    implements MigrationInterface {
    name = 'AddRoleToUsers1795200000000';

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`
            CREATE TYPE "users_role_enum"
            AS ENUM ('customer', 'owner', 'admin')
        `);

        // NOT NULL + DEFAULT 'customer' means every existing user
        // becomes a customer, and every new user defaults to customer.
        await queryRunner.query(`
            ALTER TABLE "users"
            ADD "role" "users_role_enum" NOT NULL DEFAULT 'customer'
        `);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`
            ALTER TABLE "users" DROP COLUMN "role"
        `);

        await queryRunner.query(`
            DROP TYPE "users_role_enum"
        `);
    }
}
