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

  // Бекфіл: перезберігаємо наявні товари — хук setDerivedFields порахує нові поля.
  // Та сама транзакція (req); кеш сайту поза Next не скидаємо.
  const { docs } = await payload.find({ collection: 'products', pagination: false, depth: 0, select: {}, req })
  for (const { id } of docs) {
    await payload.update({ collection: 'products', id, data: {}, req, context: { disableRevalidate: true } })
  }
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
