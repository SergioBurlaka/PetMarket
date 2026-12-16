import type { GlobalConfig } from "payload";

import { anyone, isStaff, PUBLIC_READ_WITHOUT_TOTP } from "@/access";
import { revalidateGlobal } from "@/hooks/revalidate";
import { TAGS } from "@/lib/cache";

export const SiteSettings: GlobalConfig = {
  slug: "siteSettings",
  label: "Налаштування сайту",
  admin: { group: "Сайт" },
  custom: PUBLIC_READ_WITHOUT_TOTP,
  access: { read: anyone, update: isStaff },
  hooks: { afterChange: revalidateGlobal([TAGS.siteSettings]) },
  fields: [
    { name: "phone", type: "text", label: "Телефон" },
    { name: "topBarText", type: "text", label: "Текст верхньої смуги" },
    { name: "instagramUrl", type: "text", label: "Instagram" },
    {
      // Без фото права половина банера — пудровий фон з лапками (Hero)
      name: "heroImage",
      type: "upload",
      label: "Фото банера на головній",
      relationTo: "media",
      admin: { description: "Необов'язково. Права половина банера на планшеті й десктопі; на телефоні не показується." },
    },
    {
      // Реквізити для публічної оферти, політики конфіденційності й підвалу (src/lib/pages.ts).
      // Порожнє поле — рядок на сайті не показується; заглушок не підставляємо
      type: "collapsible",
      label: "Продавець",
      admin: { description: "Обов'язково перед запуском: показується в публічній оферті, політиці конфіденційності й підвалі. Телефон — поле «Телефон» вище." },
      fields: [
        { name: "sellerName", type: "text", label: "Найменування", admin: { description: "Напр. «ФОП Іваненко Іван Іванович»." } },
        { name: "sellerTaxId", type: "text", label: "РНОКПП / код ЄДРПОУ" },
        { name: "sellerAddress", type: "text", label: "Адреса" },
        { name: "sellerEmail", type: "email", label: "Email" },
      ],
    },
    {
      name: "weeklyPromos",
      type: "array",
      label: "Акції тижня",
      labels: { singular: "Акція", plural: "Акції" },
      fields: [
        { name: "label", type: "text", label: "Назва", required: true },
        { name: "badge", type: "text", label: "Бейдж", admin: { description: "Напр. «3+1», «−10%»." } },
        {
          name: "accent",
          type: "select",
          label: "Колір бейджа",
          defaultValue: "navy",
          options: [
            { label: "Темно-синій", value: "navy" },
            { label: "Кораловий (знижка)", value: "coral" },
          ],
        },
      ],
    },
  ],
};
