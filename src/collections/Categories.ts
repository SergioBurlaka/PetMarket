import type { CollectionConfig } from "payload";

import { anyone, isStaff, PUBLIC_READ_WITHOUT_TOTP } from "@/access";
import { slugField } from "@/fields";
import { revalidateCollection } from "@/hooks/revalidate";
import { TAGS } from "@/lib/cache";
import { categoryPreviewUrl } from "@/lib/sitePreview";

// Категорія — тип товару, дерево через parent. Плагін nested-docs додає breadcrumbs
// (повний шлях «Наповнювачі › Силікагелеві») — див. payload.config.ts.
export const Categories: CollectionConfig = {
  slug: "categories",
  labels: { singular: "Категорія", plural: "Категорії" },
  admin: {
    useAsTitle: "name",
    defaultColumns: ["name", "parent", "slug", "order"],
    group: "Каталог",
    // «Переглянути» — сторінка категорії на сайті; шлях — через slug предків, тож читаємо всі категорії
    // (десятки записів, лише при відкритті документа в адмінці)
    preview: async (doc, { req }) => {
      const { docs } = await req.payload.find({
        collection: "categories",
        depth: 0,
        pagination: false,
        select: { name: true, slug: true, parent: true },
        req,
      });
      return categoryPreviewUrl(doc, docs);
    },
  },
  defaultSort: "order",
  custom: PUBLIC_READ_WITHOUT_TOTP,
  access: { read: anyone, create: isStaff, update: isStaff, delete: isStaff },
  hooks: revalidateCollection([TAGS.categories]),
  fields: [
    { name: "name", type: "text", label: "Назва", required: true },
    slugField("name"),
    {
      name: "parent",
      type: "relationship",
      label: "Батьківська категорія",
      relationTo: "categories",
      admin: { position: "sidebar" },
      // Категорія не може бути батьком сама собі
      filterOptions: ({ id }) => (id ? { id: { not_equals: id } } : true),
    },
    {
      name: "shortName",
      type: "text",
      label: "Коротка назва",
      admin: { description: "Для плитки на головній, якщо повна назва задовга. Порожньо — береться назва." },
    },
    { name: "icon", type: "text", label: "Іконка", admin: { description: "Ім'я іконки з src/components/Icon.tsx." } },
    { name: "order", type: "number", label: "Порядок", defaultValue: 0 },
    {
      name: "showOnHome",
      type: "checkbox",
      label: "Показувати на головній",
      defaultValue: false,
      admin: { position: "sidebar", description: "Плитки швидких категорій: до 8 штук, за полем «Порядок»." },
    },
  ],
};
