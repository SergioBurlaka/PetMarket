// Адреси сторінок сайту для кнопки «Переглянути» в адмінці (admin.preview колекцій).
// Адмінка й сайт на одному домені — тож адреси відносні. null — Payload кнопку не показує.

import { buildCategoryTree, categoryHref, type CategoryNode } from "./catalog/categoryTree";
import { isPageSlug } from "./pages";

type Doc = Record<string, unknown>;

const slugOf = (doc: Doc): string | null => (typeof doc.slug === "string" && doc.slug ? doc.slug : null);

/** Зв'язок у документі Payload — id або вкладений документ (залежно від depth) */
const relationId = (value: unknown): number | null => {
  if (typeof value === "number") return value;
  if (value && typeof value === "object" && typeof (value as { id?: unknown }).id === "number") return (value as { id: number }).id;
  return null;
};

/** Товар; чернетка — null: сторінки на сайті ще немає (404), кнопка лише заплутала б */
export function productPreviewUrl(doc: Doc): string | null {
  const slug = slugOf(doc);
  return slug && doc.status === "published" ? `/product/${encodeURIComponent(slug)}` : null;
}

/** Тварина — сторінка /{slug} */
export function animalPreviewUrl(doc: Doc): string | null {
  const slug = slugOf(doc);
  return slug ? `/${encodeURIComponent(slug)}` : null;
}

/** Текстова сторінка — /{slug}; лише п'ять відомих адрес, інша — null */
export function pagePreviewUrl(doc: Doc): string | null {
  return isPageSlug(doc.slug) ? `/${doc.slug}` : null;
}

/** Категорія — /catalog/{slug предків}/{slug}; categories — усі категорії (для шляху через батьків) */
export function categoryPreviewUrl(doc: Doc, categories: Doc[]): string | null {
  if (typeof doc.id !== "number" || !slugOf(doc)) return null;
  const nodes: CategoryNode[] = categories.flatMap((c) =>
    typeof c.id === "number" && slugOf(c)
      ? [{ id: c.id, name: String(c.name ?? ""), slug: slugOf(c) as string, parent: relationId(c.parent), order: 0 }]
      : [],
  );
  // Щойно збережена категорія може ще не потрапити в переданий список — беремо її саму
  if (!nodes.some((n) => n.id === doc.id)) {
    nodes.push({ id: doc.id, name: String(doc.name ?? ""), slug: slugOf(doc) as string, parent: relationId(doc.parent), order: 0 });
  }
  return categoryHref(buildCategoryTree(nodes), doc.id);
}
