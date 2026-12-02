import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_orders_source" AS ENUM('site', 'admin');
  ALTER TABLE "orders_items" ADD COLUMN "pack_label" varchar;
  ALTER TABLE "orders_items" ADD COLUMN "preorder" boolean DEFAULT false;
  ALTER TABLE "orders" ADD COLUMN "source" "enum_orders_source" DEFAULT 'admin' NOT NULL;
  ALTER TABLE "orders" ADD COLUMN "checkout_key" varchar;
  CREATE UNIQUE INDEX "orders_checkout_key_idx" ON "orders" USING btree ("checkout_key");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   DROP INDEX "orders_checkout_key_idx";
  ALTER TABLE "orders_items" DROP COLUMN "pack_label";
  ALTER TABLE "orders_items" DROP COLUMN "preorder";
  ALTER TABLE "orders" DROP COLUMN "source";
  ALTER TABLE "orders" DROP COLUMN "checkout_key";
  DROP TYPE "public"."enum_orders_source";`)
}
