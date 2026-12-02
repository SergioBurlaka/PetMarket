import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_products_variants_pack_unit" AS ENUM('g', 'ml');
  ALTER TABLE "products" ALTER COLUMN "step_grams" SET DEFAULT 10;
  ALTER TABLE "products_variants" ADD COLUMN "pack_amount" numeric;
  ALTER TABLE "products_variants" ADD COLUMN "pack_unit" "enum_products_variants_pack_unit" DEFAULT 'g';`)

  // Рішення власників: крок ваги — 10 г для всіх товарів на вагу. Чистим SQL, як і інші
  // бекфіли: не залежить від валідації й не чіпає updated_at (сортування «популярні»).
  // Похідних полів крок не зачіпає (inStock рахується від minGrams).
  await db.execute(sql`
   UPDATE "products" SET "step_grams" = 10 WHERE "unit" = 'kg';`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  // Попередні значення step_grams не відновлюються: до міграції вони не зберігались окремо
  await db.execute(sql`
   ALTER TABLE "products" ALTER COLUMN "step_grams" SET DEFAULT 100;
  ALTER TABLE "products_variants" DROP COLUMN "pack_amount";
  ALTER TABLE "products_variants" DROP COLUMN "pack_unit";
  DROP TYPE "public"."enum_products_variants_pack_unit";`)
}
