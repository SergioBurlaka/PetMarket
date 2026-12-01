import type { CollectionConfig } from "payload";

import { isStaff } from "@/access";

// Журнал руху складу. Записи створюються лише хуком товару (та в наступних
// завданнях — оформленням замовлення) і не змінюються: журнал має бути незмінним.
export const StockMovements: CollectionConfig = {
  slug: "stockMovements",
  labels: { singular: "Рух складу", plural: "Рух складу" },
  admin: {
    useAsTitle: "id",
    defaultColumns: ["createdAt", "product", "variantSku", "delta", "quantityAfter", "reason", "user"],
    group: "Магазин",
  },
  defaultSort: "-createdAt",
  access: {
    read: isStaff,
    create: () => false,
    update: () => false,
    delete: () => false,
  },
  fields: [
    { name: "product", type: "relationship", label: "Товар", relationTo: "products", required: true, index: true },
    { name: "variantSku", type: "text", label: "Артикул фасування" },
    { name: "delta", type: "number", label: "Зміна (+/−)", required: true },
    { name: "quantityAfter", type: "number", label: "Залишок після", required: true },
    {
      name: "reason",
      type: "select",
      label: "Причина",
      required: true,
      options: [
        { label: "Ручна зміна", value: "manual" },
        { label: "Замовлення", value: "order" },
        { label: "Інвентаризація", value: "inventory" },
      ],
    },
    { name: "user", type: "relationship", label: "Хто змінив", relationTo: "users" },
    { name: "note", type: "textarea", label: "Примітка" },
  ],
};
