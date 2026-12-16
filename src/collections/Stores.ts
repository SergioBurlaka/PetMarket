import type { CollectionConfig } from "payload";

import { anyone, isStaff, PUBLIC_READ_WITHOUT_TOTP } from "@/access";
import { revalidateCollection } from "@/hooks/revalidate";
import { TAGS } from "@/lib/cache";

// Офлайн-магазини для самовивозу. Склад спільний — залишки тут не зберігаються.
export const Stores: CollectionConfig = {
  slug: "stores",
  labels: { singular: "Магазин", plural: "Магазини" },
  admin: { useAsTitle: "name", defaultColumns: ["name", "address", "hours", "order"], group: "Магазин" },
  defaultSort: "order",
  custom: PUBLIC_READ_WITHOUT_TOTP,
  access: { read: anyone, create: isStaff, update: isStaff, delete: isStaff },
  hooks: revalidateCollection([TAGS.stores]),
  fields: [
    { name: "name", type: "text", label: "Назва", required: true },
    { name: "address", type: "text", label: "Адреса", required: true },
    { name: "note", type: "text", label: "Примітка", admin: { description: "Напр. «ТЦ «Айсберг», 2 поверх»." } },
    { name: "hours", type: "text", label: "Графік роботи" },
    { name: "phone", type: "text", label: "Телефон" },
    {
      type: "row",
      fields: [
        { name: "lat", type: "number", label: "Широта" },
        { name: "lng", type: "number", label: "Довгота" },
      ],
    },
    {
      // Без фото картка магазину на сайті показує іконку-мітку замість блоку фото
      name: "photo",
      type: "upload",
      label: "Фото магазину",
      relationTo: "media",
      admin: { description: "Необов'язково. Без фото на сайті — лише адреса, графік і «Прокласти маршрут»." },
    },
    { name: "order", type: "number", label: "Порядок", defaultValue: 0 },
  ],
};
