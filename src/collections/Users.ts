import type { CollectionConfig } from "payload";

import { isAdmin, isAdminField, isAdminOrSelf } from "@/access";

export const Users: CollectionConfig = {
  slug: "users",
  labels: { singular: "Користувач", plural: "Користувачі" },
  auth: true,
  admin: {
    useAsTitle: "email",
    defaultColumns: ["email", "name", "role"],
    group: "Налаштування",
    // Пункт «Користувачі» — лише адміну. Доступи не змінюються: менеджер редагує себе (і пароль)
    // через меню акаунта /admin/account — його Payload показує й для схованої колекції
    hidden: ({ user }) => user?.role !== "admin",
  },
  access: {
    // Керує користувачами лише адміністратор; менеджер бачить і редагує себе
    create: isAdmin,
    read: isAdminOrSelf,
    update: isAdminOrSelf,
    delete: isAdmin,
  },
  hooks: {
    beforeChange: [
      // Перший користувач (екран «Створити першого користувача») стає адміністратором,
      // інакше з роллю за замовчуванням ніхто не зміг би керувати користувачами
      async ({ data, operation, req }) => {
        if (operation !== "create") return data;
        const { totalDocs } = await req.payload.count({ collection: "users", req });
        return totalDocs === 0 ? { ...data, role: "admin" } : data;
      },
    ],
  },
  fields: [
    { name: "name", type: "text", label: "Ім'я" },
    {
      name: "role",
      type: "select",
      label: "Роль",
      required: true,
      defaultValue: "manager",
      options: [
        { label: "Адміністратор", value: "admin" },
        { label: "Менеджер", value: "manager" },
      ],
      // Менеджер не може підвищити собі роль
      access: { create: isAdminField, update: isAdminField },
      saveToJWT: true,
    },
  ],
};
