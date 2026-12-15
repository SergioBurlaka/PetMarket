import type { CollectionConfig } from "payload";

import { anyone, isStaff, PUBLIC_READ_WITHOUT_TOTP } from "@/access";
import { slugField } from "@/fields";
import { revalidateCollection } from "@/hooks/revalidate";
import { TAGS } from "@/lib/cache";
import { animalPreviewUrl } from "@/lib/sitePreview";
import { isReservedSlug } from "@/lib/reservedSlugs";

// Сторінка тварини — /<slug> на верхньому рівні: slug не може збігтися з маршрутом сайту
const animalSlugField = slugField("name", (value) =>
  value && isReservedSlug(value) ? `Slug «${value}» зарезервований під сторінку сайту — оберіть інший` : true,
);

// Тварина — окремий від категорії вимір каталогу: товар може підходити кільком тваринам
export const Animals: CollectionConfig = {
  slug: "animals",
  labels: { singular: "Тварина", plural: "Тварини" },
  admin: {
    useAsTitle: "name",
    defaultColumns: ["name", "slug", "icon", "order"],
    group: "Каталог",
    // «Переглянути» — сторінка тварини на сайті
    preview: (doc) => animalPreviewUrl(doc),
  },
  defaultSort: "order",
  custom: PUBLIC_READ_WITHOUT_TOTP,
  access: { read: anyone, create: isStaff, update: isStaff, delete: isStaff },
  hooks: revalidateCollection([TAGS.animals]),
  fields: [
    { name: "name", type: "text", label: "Назва", required: true },
    animalSlugField,
    {
      name: "icon",
      type: "text",
      label: "Іконка",
      admin: { description: "Ім'я іконки з src/components/Icon.tsx, напр. dog, cat, bird." },
    },
    { name: "order", type: "number", label: "Порядок", defaultValue: 0 },
  ],
};
