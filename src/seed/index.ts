// Тестові дані магазину. Запуск: npm run seed
// Ідемпотентний: повторний запуск оновлює наявні записи (за slug / sku / email), а не дублює їх.
import config from "@payload-config";
import { type CollectionSlug, getPayload, type Payload, type Where } from "payload";

import { instagramUrl, promos } from "@/data/home";

import * as data from "./data";

type Stats = Record<string, { created: number; updated: number }>;
const stats: Stats = {};

/** Знайти запис за умовою й оновити, або створити, якщо його нема */
async function upsert<T extends { id: number }>(
  payload: Payload,
  collection: CollectionSlug,
  where: Where,
  doc: Record<string, unknown>,
): Promise<T> {
  stats[collection] ??= { created: 0, updated: 0 };
  const { docs } = await payload.find({ collection, where, limit: 1, depth: 0, pagination: false });
  if (docs[0]) {
    stats[collection].updated++;
    return (await payload.update({ collection, id: docs[0].id, data: doc })) as unknown as T;
  }
  stats[collection].created++;
  return (await payload.create({ collection, data: doc })) as unknown as T;
}

async function seedAdmin(payload: Payload) {
  const email = process.env.SEED_ADMIN_EMAIL;
  const password = process.env.SEED_ADMIN_PASSWORD;
  if (!email || !password) {
    throw new Error("Заповніть SEED_ADMIN_EMAIL і SEED_ADMIN_PASSWORD у .env (див. .env.example).");
  }
  const { docs } = await payload.find({ collection: "users", where: { email: { equals: email } }, limit: 1 });
  stats.users = { created: 0, updated: 0 };
  if (docs[0]) {
    // Пароль наявного адміна не перезаписуємо — його могли змінити в адмінці
    await payload.update({ collection: "users", id: docs[0].id, data: { role: "admin" } });
    stats.users.updated++;
  } else {
    await payload.create({ collection: "users", data: { email, password, role: "admin", name: "Адміністратор" } });
    stats.users.created++;
  }
}

async function seedCategories(payload: Payload): Promise<Map<string, number>> {
  const ids = new Map<string, number>();
  for (const [order, { children, ...category }] of data.categories.entries()) {
    const parent = await upsert<{ id: number }>(payload, "categories", { slug: { equals: category.slug } }, {
      ...category,
      order: order + 1,
      parent: null,
    });
    ids.set(category.slug, parent.id);
    for (const [childOrder, child] of (children ?? []).entries()) {
      const doc = await upsert<{ id: number }>(payload, "categories", { slug: { equals: child.slug } }, {
        ...child,
        order: childOrder + 1,
        parent: parent.id,
      });
      ids.set(child.slug, doc.id);
    }
  }
  return ids;
}

async function seedBySlug(payload: Payload, collection: CollectionSlug, items: { slug: string }[]) {
  const ids = new Map<string, number>();
  for (const item of items) {
    const doc = await upsert<{ id: number }>(payload, collection, { slug: { equals: item.slug } }, item);
    ids.set(item.slug, doc.id);
  }
  return ids;
}

function idOf(ids: Map<string, number>, slug: string, kind: string): number {
  const id = ids.get(slug);
  if (id === undefined) throw new Error(`Seed: невідомий ${kind} «${slug}»`);
  return id;
}

const payload = await getPayload({ config });

await seedAdmin(payload);
const animalIds = await seedBySlug(payload, "animals", data.animals);
const categoryIds = await seedCategories(payload);
const brandIds = await seedBySlug(payload, "brands", data.brands);

for (const store of data.stores) {
  await upsert(payload, "stores", { address: { equals: store.address } }, store);
}

for (const product of data.products) {
  await upsert(payload, "products", { sku: { equals: product.sku } }, {
    ...product,
    status: product.status ?? "published",
    unit: product.unit ?? "piece",
    category: idOf(categoryIds, product.category, "категорія"),
    animals: product.animals.map((slug) => idOf(animalIds, slug, "тварина")),
    brand: product.brand ? idOf(brandIds, product.brand, "бренд") : null,
  });
}

await payload.updateGlobal({
  slug: "siteSettings",
  data: {
    topBarText: "Самовивіз з 3 магазинів у Запоріжжі · Доставка Новою Поштою по всій Україні",
    instagramUrl,
    weeklyPromos: promos,
  },
});

for (const [collection, { created, updated }] of Object.entries(stats)) {
  payload.logger.info(`${collection}: створено ${created}, оновлено ${updated}`);
}
payload.logger.info("Seed завершено.");
process.exit(0);
