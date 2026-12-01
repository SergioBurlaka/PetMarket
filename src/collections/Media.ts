import type { CollectionConfig } from "payload";

import { anyone, isStaff } from "@/access";

export const Media: CollectionConfig = {
  slug: "media",
  labels: { singular: "Зображення", plural: "Зображення" },
  admin: { group: "Каталог" },
  access: {
    read: anyone,
    create: isStaff,
    update: isStaff,
    delete: isStaff,
  },
  upload: {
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
