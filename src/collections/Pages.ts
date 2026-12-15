import {
  BoldFeature,
  FixedToolbarFeature,
  HeadingFeature,
  InlineToolbarFeature,
  LinkFeature,
  lexicalEditor,
  OrderedListFeature,
  ParagraphFeature,
  UnorderedListFeature,
} from "@payloadcms/richtext-lexical";
import type { CollectionConfig } from "payload";

import { anyone, isAdmin, isStaff, PUBLIC_READ_WITHOUT_TOTP } from "@/access";
import { revalidateCollection } from "@/hooks/revalidate";
import { TAGS } from "@/lib/cache";
import { PAGE_LABELS } from "@/lib/pages";
import { pagePreviewUrl } from "@/lib/sitePreview";

/** Довжина опису для пошуковиків: довший Google обрізає */
export const SEO_DESCRIPTION_MAX = 160;

/**
 * Можливості редактора тексту сторінки: лише те, що вміє RichTextContent на сайті —
 * заголовки H2/H3, абзаци, списки, жирний, посилання (на сайт ззовні або на іншу сторінку).
 * Без зображень, блоків і вбудовувань. Seed конвертує Markdown чернеток з тим самим набором.
 */
export const pageContentFeatures = [
  ParagraphFeature(),
  HeadingFeature({ enabledHeadingSizes: ["h2", "h3"] }),
  BoldFeature(),
  UnorderedListFeature(),
  OrderedListFeature(),
  LinkFeature({ enabledCollections: ["pages"], maxDepth: 1 }),
  FixedToolbarFeature(),
  InlineToolbarFeature(),
];

// Текстові сторінки сайту: набір фіксований (slug — select), сторінка = маршрут /{slug}.
// Менеджер редагує тексти; створити нову чи видалити — лише адміністратор (видалена → 404).
export const Pages: CollectionConfig = {
  slug: "pages",
  labels: { singular: "Сторінка", plural: "Сторінки" },
  admin: {
    useAsTitle: "title",
    defaultColumns: ["title", "slug", "updatedAt"],
    group: "Сайт",
    // «Переглянути» — сторінка на сайті
    preview: (doc) => pagePreviewUrl(doc),
  },
  defaultSort: "slug",
  custom: PUBLIC_READ_WITHOUT_TOTP,
  access: { read: anyone, update: isStaff, create: isAdmin, delete: isAdmin },
  hooks: revalidateCollection([TAGS.pages]),
  fields: [
    {
      name: "slug",
      type: "select",
      label: "Сторінка",
      required: true,
      unique: true,
      index: true,
      options: Object.entries(PAGE_LABELS).map(([value, label]) => ({ value, label: `${label} (/${value})` })),
      admin: { position: "sidebar", description: "Адреса сторінки на сайті. Кожна сторінка — лише одна." },
    },
    { name: "title", type: "text", label: "Заголовок", required: true },
    { name: "intro", type: "textarea", label: "Підзаголовок", admin: { description: "Одне-два речення під заголовком. Необов'язково." } },
    {
      name: "content",
      type: "richText",
      label: "Текст",
      editor: lexicalEditor({ features: pageContentFeatures }),
      admin: { description: "Перед запуском замініть усі [ЗАПОВНИТИ] і [УТОЧНИТИ]." },
    },
    {
      name: "seoDescription",
      type: "textarea",
      label: "Опис для пошуковиків",
      maxLength: SEO_DESCRIPTION_MAX,
      admin: {
        position: "sidebar",
        description: `До ${SEO_DESCRIPTION_MAX} символів — довший текст Google обріже. Показується під посиланням у результатах пошуку.`,
        components: {
          afterInput: [
            { path: "@/components/admin/CharCounter", clientProps: { path: "seoDescription", max: SEO_DESCRIPTION_MAX } },
          ],
        },
      },
    },
  ],
};
