import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "products" ADD COLUMN "min_price_kopiyky" numeric;
  ALTER TABLE "products" ADD COLUMN "in_stock" boolean;
  ALTER TABLE "products" ADD COLUMN "has_discount" boolean;
  ALTER TABLE "products" ADD COLUMN "sort_weight" numeric DEFAULT 0;
  CREATE INDEX "products_min_price_kopiyky_idx" ON "products" USING btree ("min_price_kopiyky");
  CREATE INDEX "products_in_stock_idx" ON "products" USING btree ("in_stock");
  CREATE INDEX "products_sort_weight_idx" ON "products" USING btree ("sort_weight");`)

  // Бекфіл наявних товарів — чистим SQL, а не через payload.update: міграція не залежить від
  // майбутньої схеми й валідації та не чіпає updated_at (від нього залежать «популярні»).
  // Ті самі правила, що в src/lib/productDerived.ts (далі поля підтримує хук setDerivedFields).
  await db.execute(sql`
   UPDATE "products" p SET
    "min_price_kopiyky" = COALESCE(
      (SELECT MIN(v."price_kopiyky") FROM "products_variants" v WHERE v."_parent_id" = p."id"),
      p."price_kopiyky"),
    "in_stock" = CASE
      WHEN EXISTS (SELECT 1 FROM "products_variants" v WHERE v."_parent_id" = p."id")
        THEN EXISTS (SELECT 1 FROM "products_variants" v WHERE v."_parent_id" = p."id" AND v."stock_quantity" > 0)
      WHEN p."unit" = 'kg' THEN p."stock_quantity" >= COALESCE(p."min_grams", 100)
      ELSE p."stock_quantity" > 0
    END,
    "has_discount" = CASE
      WHEN EXISTS (SELECT 1 FROM "products_variants" v WHERE v."_parent_id" = p."id")
        THEN EXISTS (SELECT 1 FROM "products_variants" v WHERE v."_parent_id" = p."id" AND v."old_price_kopiyky" > v."price_kopiyky")
      ELSE COALESCE(p."old_price_kopiyky" > p."price_kopiyky", false)
    END,
    "sort_weight" = CASE
      WHEN EXISTS (SELECT 1 FROM "products_badges" b WHERE b."parent_id" = p."id" AND b."value" = 'hit') THEN 1
      ELSE 0
    END;`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   DROP INDEX "products_min_price_kopiyky_idx";
  DROP INDEX "products_in_stock_idx";
  DROP INDEX "products_sort_weight_idx";
  ALTER TABLE "products" DROP COLUMN "min_price_kopiyky";
  ALTER TABLE "products" DROP COLUMN "in_stock";
  ALTER TABLE "products" DROP COLUMN "has_discount";
  ALTER TABLE "products" DROP COLUMN "sort_weight";`)
}
