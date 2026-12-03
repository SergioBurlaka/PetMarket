// Текстові сторінки сайту (/delivery, /about, /returns, /privacy, /terms) з колекції pages.
// Кеш — тег pages, скидається хуком колекції після правки в адмінці.

import config from "@payload-config";
import type { SerializedEditorState } from "@payloadcms/richtext-lexical/lexical";
import { getPayload } from "payload";

import { cached, TAGS } from "@/lib/cache";
import type { PageSlug } from "@/lib/pages";

import { AS_VISITOR } from "./site";

export type PageView = {
  id: number;
  slug: PageSlug;
  title: string;
  intro: string | null;
  content: SerializedEditorState | null;
  seoDescription: string | null;
  updatedAt: string;
};

/** Сторінка за slug; немає (видалив адміністратор) — null, маршрут віддає 404 */
export const getPage = cached(
  async (slug: PageSlug): Promise<PageView | null> => {
    const payload = await getPayload({ config });
    const { docs } = await payload.find({
      collection: "pages",
      where: { slug: { equals: slug } },
      limit: 1,
      pagination: false,
      // depth 1 — внутрішні посилання на інші сторінки приходять з їхнім slug
      depth: 1,
      ...AS_VISITOR,
    });
    const page = docs[0];
    if (!page) return null;
    return {
      id: page.id,
      slug: page.slug,
      title: page.title,
      intro: page.intro?.trim() || null,
      content: (page.content as SerializedEditorState | null | undefined) ?? null,
      seoDescription: page.seoDescription?.trim() || null,
      updatedAt: page.updatedAt,
    };
  },
  // Посилання між сторінками беруть slug іншої сторінки — той самий тег
  [TAGS.pages],
  "pages:bySlug",
);
