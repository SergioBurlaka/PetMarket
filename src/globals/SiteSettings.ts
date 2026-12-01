import type { GlobalConfig } from "payload";

import { anyone, isStaff } from "@/access";
import { revalidateGlobal } from "@/hooks/revalidate";
import { TAGS } from "@/lib/cache";

export const SiteSettings: GlobalConfig = {
  slug: "siteSettings",
  label: "Налаштування сайту",
  admin: { group: "Налаштування" },
  access: { read: anyone, update: isStaff },
  hooks: { afterChange: revalidateGlobal([TAGS.siteSettings]) },
  fields: [
    { name: "phone", type: "text", label: "Телефон" },
    { name: "topBarText", type: "text", label: "Текст верхньої смуги" },
    { name: "instagramUrl", type: "text", label: "Instagram" },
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
