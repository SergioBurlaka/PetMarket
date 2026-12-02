import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_orders_np_warehouse_kind" AS ENUM('branch', 'postomat');
  ALTER TABLE "orders" ADD COLUMN "np_warehouse_kind" "enum_orders_np_warehouse_kind";
  ALTER TABLE "orders" ADD COLUMN "np_verified" boolean;`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "orders" DROP COLUMN "np_warehouse_kind";
  ALTER TABLE "orders" DROP COLUMN "np_verified";
  DROP TYPE "public"."enum_orders_np_warehouse_kind";`)
}
