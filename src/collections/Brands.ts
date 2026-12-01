import type { CollectionConfig } from "payload";

import { anyone, isStaff } from "@/access";
import { slugField } from "@/fields";

export const Brands: CollectionConfig = {
  slug: "brands",
  labels: { singular: "Бренд", plural: "Бренди" },
  admin: { useAsTitle: "name", defaultColumns: ["name", "slug"], group: "Каталог" },
  defaultSort: "name",
  access: { read: anyone, create: isStaff, update: isStaff, delete: isStaff },
  fields: [
    { name: "name", type: "text", label: "Назва", required: true },
    slugField("name"),
    { name: "logo", type: "upload", label: "Логотип", relationTo: "media" },
  ],
};
