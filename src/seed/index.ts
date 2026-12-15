// Тестові дані магазину. Запуск: npm run seed
// Ідемпотентний: повторний запуск оновлює наявні записи (за slug / sku / email), а не дублює їх.
import { readFileSync } from "node:fs";
import path from "node:path";

import config from "@payload-config";
import { convertMarkdownToLexical, editorConfigFactory } from "@payloadcms/richtext-lexical";
import { type CollectionSlug, getPayload, type Payload, type Where } from "payload";

import { pageContentFeatures } from "@/collections/Pages";
import { DISABLE_REVALIDATE } from "@/hooks/revalidate";
import { parsePagesDraft } from "@/lib/pagesDraft";
import { staffPasswordError } from "@/lib/staffPassword";

import * as data from "./data";

// Seed працює поза Next (payload run) — скидати кеш сайту тут нема чим і нема потреби
const context = DISABLE_REVALIDATE;

type Stats = Record<string, { created: number; updated: number }>;
const stats: Stats = {};

type SeedDoc = Record<string, unknown>;

/**
 * Знайти запис за умовою й оновити, або створити, якщо його нема.
 * doc може бути функцією від наявного запису — щоб зберегти в ньому те, що треба.
 */
async function upsert<T extends { id: number }>(
  payload: Payload,
  collection: CollectionSlug,
  where: Where,
  doc: SeedDoc | ((existing: SeedDoc | undefined) => SeedDoc),
): Promise<T> {
  stats[collection] ??= { created: 0, updated: 0 };
  const { docs } = await payload.find({ collection, where, limit: 1, depth: 0, pagination: false });
  const existing = docs[0] as unknown as SeedDoc | undefined;
  const data = typeof doc === "function" ? doc(existing) : doc;
  if (existing) {
    stats[collection].updated++;
    return (await payload.update({ collection, id: existing.id as number, data, context })) as unknown as T;
  }
  stats[collection].created++;
  return (await payload.create({ collection, data, context })) as unknown as T;
}

/**
 * Фасування зберігають свої id: без них Payload створює нові рядки масиву,
 * і журнал складу бачив би «списання + надходження» при кожному повторному seed.
 */
function keepVariantIds(variants: data.ProductSeed["variants"], existing: SeedDoc | undefined) {
  const existingVariants = (existing?.variants ?? []) as { id: string; sku: string }[];
  return variants?.map((variant) => ({
    ...variant,
    id: existingVariants.find((v) => v.sku === variant.sku)?.id,
  }));
}

/** Простий текст → документ Lexical (поле richText): кожен абзац через порожній рядок — окремий paragraph */
function lexicalFromText(text: string | undefined) {
  if (!text) return null;
  const paragraphs = text.split(/\n{2,}/).map((p) => ({
    type: "paragraph",
    version: 1,
    direction: "ltr" as const,
    format: "" as const,
    indent: 0,
    textFormat: 0,
    children: [{ type: "text", version: 1, text: p.trim(), format: 0, detail: 0, mode: "normal", style: "" }],
  }));
  return { root: { type: "root", version: 1, direction: "ltr" as const, format: "" as const, indent: 0, children: paragraphs } };
}

type SeedUser = { email: string; password: string; role: "admin" | "manager"; name: string };

/**
 * Користувач за email. Пароль наявного не перезаписуємо — його могли змінити в адмінці.
 * forceRole — наявному повертаємо роль (адміну: без нього нікому керувати користувачами);
 * інакше роль наявного не чіпаємо (тестового менеджера могли підвищити в адмінці).
 */
async function seedUser(payload: Payload, { email, password, role, name }: SeedUser, { forceRole }: { forceRole: boolean }) {
  // Payload зберігає email у нижньому регістрі — шукаємо так само, інакше «Admin@…» дав би дублікат
  const { docs } = await payload.find({ collection: "users", where: { email: { equals: email.trim().toLowerCase() } }, limit: 1 });
  stats.users ??= { created: 0, updated: 0 };
  if (!docs[0]) {
    await payload.create({ collection: "users", data: { email, password, role, name }, context });
    stats.users.created++;
  } else if (forceRole) {
    await payload.update({ collection: "users", id: docs[0].id, data: { role }, context });
    stats.users.updated++;
  }
}

/** Адміністратор (обов'язково) і тестовий менеджер (необов'язково: обидві змінні або жодної) */
async function seedStaff(payload: Payload) {
  const email = process.env.SEED_ADMIN_EMAIL;
  const password = process.env.SEED_ADMIN_PASSWORD;
  if (!email || !password) {
    throw new Error("Заповніть SEED_ADMIN_EMAIL і SEED_ADMIN_PASSWORD у .env (див. .env.example).");
  }
  // Змінні менеджера перевіряємо до будь-якого запису: помилка налаштувань не має лишити seed напівзробленим
  const managerEmail = process.env.SEED_MANAGER_EMAIL;
  const managerPassword = process.env.SEED_MANAGER_PASSWORD;
  // Половина налаштувань — помилка, а не тихий пропуск: інакше здається, що менеджер створений
  if (Boolean(managerEmail) !== Boolean(managerPassword)) {
    throw new Error("Задайте обидві змінні SEED_MANAGER_EMAIL і SEED_MANAGER_PASSWORD або залиште обидві порожніми.");
  }
  if (managerEmail && managerEmail.trim().toLowerCase() === email.trim().toLowerCase()) {
    throw new Error("SEED_MANAGER_EMAIL збігається з SEED_ADMIN_EMAIL — менеджер має бути окремим користувачем.");
  }
  // Те саме правило, що й в адмінці (src/collections/Users.ts); пояснення — без значення пароля
  for (const [name, value] of [["SEED_ADMIN_PASSWORD", password], ["SEED_MANAGER_PASSWORD", managerPassword]] as const) {
    const error = staffPasswordError(value);
    if (error) throw new Error(`${name}: ${error}`);
  }

  await seedUser(payload, { email, password, role: "admin", name: "Адміністратор" }, { forceRole: true });
  if (managerEmail && managerPassword) {
    await seedUser(payload, { email: managerEmail, password: managerPassword, role: "manager", name: "Менеджер" }, { forceRole: false });
  }
}

async function seedCategories(payload: Payload): Promise<Map<string, number>> {
  const ids = new Map<string, number>();
  for (const [order, { children, ...category }] of data.categories.entries()) {
    const parent = await upsert<{ id: number }>(payload, "categories", { slug: { equals: category.slug } }, {
      ...category,
      // Явні значення, щоб повторний seed повертав плитки головної до стану з data.ts
      shortName: category.shortName ?? null,
      showOnHome: category.showOnHome ?? false,
      order: order + 1,
      parent: null,
    });
    ids.set(category.slug, parent.id);
    for (const [childOrder, child] of (children ?? []).entries()) {
      const doc = await upsert<{ id: number }>(payload, "categories", { slug: { equals: child.slug } }, {
        ...child,
        showOnHome: false,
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

/**
 * Текстові сторінки з docs/content/pages-draft.md. Створюються лише відсутні: наявні не чіпаємо —
 * їх уже могли відредагувати в адмінці (замінити [ЗАПОВНИТИ]/[УТОЧНИТИ]).
 */
async function seedPages(payload: Payload) {
  stats.pages ??= { created: 0, updated: 0 };
  const source = readFileSync(path.resolve(process.cwd(), "docs/content/pages-draft.md"), "utf8");
  const editorConfig = await editorConfigFactory.fromFeatures({ config: payload.config, features: pageContentFeatures });
  for (const page of parsePagesDraft(source)) {
    const { totalDocs } = await payload.count({ collection: "pages", where: { slug: { equals: page.slug } } });
    if (totalDocs > 0) continue;
    const content = convertMarkdownToLexical({ editorConfig, markdown: page.markdown });
    await payload.create({
      collection: "pages",
      data: { slug: page.slug, title: page.title, intro: page.intro, seoDescription: page.seoDescription, content },
      context,
    });
    stats.pages.created++;
  }
}

const payload = await getPayload({ config });

await seedStaff(payload);
const animalIds = await seedBySlug(payload, "animals", data.animals);
const categoryIds = await seedCategories(payload);
const brandIds = await seedBySlug(payload, "brands", data.brands);

for (const store of data.stores) {
  await upsert(payload, "stores", { address: { equals: store.address } }, store);
}

for (const product of data.products) {
  await upsert(payload, "products", { sku: { equals: product.sku } }, (existing) => ({
    ...product,
    description: lexicalFromText(product.description),
    variants: keepVariantIds(product.variants, existing),
    // Явно, як showOnHome у категорій: повторний seed повертає бейджі до data.ts —
    // інакше відмічений в адмінці «hit» лишився б і хітів стало б більше 8
    badges: product.badges ?? [],
    status: product.status ?? "published",
    unit: product.unit ?? "piece",
    category: idOf(categoryIds, product.category, "категорія"),
    animals: product.animals.map((slug) => idOf(animalIds, slug, "тварина")),
    brand: product.brand ? idOf(brandIds, product.brand, "бренд") : null,
  }));
}

await payload.updateGlobal({ slug: "siteSettings", data: data.siteSettings, context });
await seedPages(payload);

for (const [collection, { created, updated }] of Object.entries(stats)) {
  payload.logger.info(`${collection}: створено ${created}, оновлено ${updated}`);
}
payload.logger.info("Seed завершено.");
process.exit(0);
