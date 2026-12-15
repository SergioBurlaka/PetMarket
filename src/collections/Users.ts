import { NotFound, ValidationError, type CollectionConfig } from "payload";

import { isAdmin, isAdminField, isAdminOrSelf } from "@/access";
import { PASSWORD_RESET_SUBJECT, passwordResetEmailHtml } from "@/lib/email/passwordResetEmail";
import { isNonCanonicalStaffAuthPath } from "@/lib/staffAuthRateLimit";
import { staffPasswordError } from "@/lib/staffPassword";
import { resetTotpEndpoint } from "@/lib/staffTotpReset";

const MINUTE_MS = 60 * 1000;
const HOUR_S = 60 * 60;

type BeforeOperation = NonNullable<NonNullable<CollectionConfig["hooks"]>["beforeOperation"]>[number];

/**
 * Вхід і відновлення пароля — лише за канонічним шляхом, який рахує ліміт за IP у proxy:
 * Payload знайшов би й `/api/users/LOGIN` (src/lib/staffAuthRateLimit.ts). Local API шляху не має.
 */
export const canonicalAuthPath: BeforeOperation = ({ args, operation, req }) => {
  if ((operation === "login" || operation === "forgotPassword") && isNonCanonicalStaffAuthPath(req?.pathname ?? "")) {
    throw new NotFound(req.t);
  }
  return args;
};

/**
 * Довжина нового пароля. Саме beforeOperation: при відновленні пароля (resetPassword)
 * beforeValidate/beforeChange отримують документ без нового пароля у відкритому вигляді.
 */
export const checkStaffPassword: BeforeOperation = ({ args, operation }) => {
  if (operation !== "create" && operation !== "update" && operation !== "resetPassword") return args;
  const message = staffPasswordError(args.data?.password);
  // req.t — щоб загальний текст помилки («Поле … некоректне») був українською, а не англійською
  if (message) {
    throw new ValidationError({ collection: "users", errors: [{ path: "password", message }] }, args.req?.t);
  }
  return args;
};

export const Users: CollectionConfig = {
  slug: "users",
  labels: { singular: "Користувач", plural: "Користувачі" },
  auth: {
    // Після 5 невірних паролів акаунт блокується на 15 хв. Лічильник — на акаунт, не на IP:
    // перебір багатьох email з одного IP стримує ліміт у src/proxy.ts
    maxLoginAttempts: 5,
    lockTime: 15 * MINUTE_MS,
    // Секунди. Адмінка сама продовжує сесію, поки людина працює, — фактично це 8 год без активності
    tokenExpiration: 8 * HOUR_S,
    cookies: {
      // На http://localhost secure-cookie браузер не зберіг би — лише в production
      secure: process.env.NODE_ENV === "production",
      // Не Strict: посилання на /admin/... з Telegram інакше відкривало б сторінку входу
      sameSite: "Lax",
    },
    // Лист українською; посилання — від SITE_URL, не від Host запиту (passwordResetEmail.ts).
    // Підтвердження email (verify) не вмикаємо: персонал заводить адмін
    forgotPassword: {
      generateEmailSubject: () => PASSWORD_RESET_SUBJECT,
      generateEmailHTML: (args) => passwordResetEmailHtml({ token: args?.token ?? "", name: args?.user?.name }),
    },
  },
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
    // Зняти блокування (і лічильник невірних кодів 2FA) — лише адмін; плагін 2FA радить так само
    unlock: isAdmin,
  },
  endpoints: [resetTotpEndpoint],
  hooks: {
    beforeOperation: [canonicalAuthPath, checkStaffPassword],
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
    {
      // Кнопка «Скинути 2FA» — лише адміну в чужій картці (src/lib/staffTotpReset.ts)
      name: "totpReset",
      type: "ui",
      admin: { position: "sidebar", components: { Field: "@/components/admin/ResetTotpButton" } },
    },
  ],
};
