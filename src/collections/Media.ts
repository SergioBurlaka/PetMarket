import path from "path";
import type { CollectionConfig } from "payload";

import { anyone, isStaff, PUBLIC_READ_WITHOUT_TOTP } from "@/access";
import { revalidateCollection } from "@/hooks/revalidate";
import { TAGS } from "@/lib/cache";

export const Media: CollectionConfig = {
  slug: "media",
  labels: { singular: "Зображення", plural: "Зображення" },
  admin: { group: "Каталог" },
  custom: PUBLIC_READ_WITHOUT_TOTP,
  access: {
    read: anyone,
    create: isStaff,
    update: isStaff,
    delete: isStaff,
  },
  // Фото й логотипи потрапляють у кешовані картки товарів, плитки брендів, картки магазинів і банер
  hooks: revalidateCollection([TAGS.products, TAGS.brands, TAGS.stores, TAGS.siteSettings]),
  upload: {
    // Тека файлів: MEDIA_DIR або «media» відносно робочої теки (корінь проєкту; у контейнері —
    // /app/media, там змонтовано volume, щоб фото пережили оновлення образу)
    staticDir: path.resolve(process.cwd(), process.env.MEDIA_DIR || "media"),
    mimeTypes: ["image/*"],
    // Розміри для сайту: прев'ю в адмінці, картка товару, повний екран
    imageSizes: [
      { name: "thumbnail", width: 300, formatOptions: { format: "webp" } },
      { name: "card", width: 600, formatOptions: { format: "webp" } },
      { name: "full", width: 1200, formatOptions: { format: "webp" } },
    ],
    adminThumbnail: "thumbnail",
  },
  fields: [
    {
      name: "alt",
      type: "text",
      label: "Опис зображення (alt)",
      required: true,
    },
  ],
};
