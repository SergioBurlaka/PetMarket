import type { CollectionConfig } from "payload";

import { anyone, isStaff } from "@/access";
import { slugField } from "@/fields";
import { revalidateCollection } from "@/hooks/revalidate";
import { TAGS } from "@/lib/cache";

// Тварина — окремий від категорії вимір каталогу: товар може підходити кільком тваринам
export const Animals: CollectionConfig = {
  slug: "animals",
  labels: { singular: "Тварина", plural: "Тварини" },
  admin: {
    useAsTitle: "name",
    defaultColumns: ["name", "slug", "icon", "order"],
    group: "Каталог",
  },
  defaultSort: "order",
  access: { read: anyone, create: isStaff, update: isStaff, delete: isStaff },
  hooks: revalidateCollection([TAGS.animals]),
  fields: [
    { name: "name", type: "text", label: "Назва", required: true },
    slugField("name"),
    {
      name: "icon",
      type: "text",
      label: "Іконка",
      admin: { description: "Ім'я іконки з src/components/Icon.tsx, напр. dog, cat, bird." },
    },
    { name: "order", type: "number", label: "Порядок", defaultValue: 0 },
  ],
};
