import type { Access, CollectionConfig } from "payload";
import { totpAccess } from "payload-totp";

import { isStaff, PUBLIC_READ_WITHOUT_TOTP } from "@/access";
import { kopiykyField, slugField, stockQuantityField } from "@/fields";
import { revalidateCollection } from "@/hooks/revalidate";
import { TAGS } from "@/lib/cache";
import { DEFAULT_MIN_GRAMS, MIN_WEIGHT_GRAMS } from "@/lib/productDerived";
import { productPreviewUrl } from "@/lib/sitePreview";

import { logStockMovements } from "./hooks/logStockMovements";
import { setDerivedFields } from "./hooks/setDerivedFields";
import { validateSkus } from "./hooks/validateSkus";

const PUBLISHED_ONLY = { status: { equals: "published" } };

// Персонал бачить усі товари, включно з чернетками, лише після коду 2FA (payload-totp).
// Обгортку плагіна для read вимкнено (PUBLIC_READ_WITHOUT_TOTP): вона заборонила б читання аноніму
const staffAfterTotp = totpAccess(() => true);

// Відвідувачі сайту — і персонал, що ще не ввів код, — бачать лише опубліковані товари
export const publishedOrStaff: Access = async (args) => {
  if (!args.req.user) return PUBLISHED_ONLY;
  const staff = await staffAfterTotp(args);
  return staff === false ? PUBLISHED_ONLY : staff;
};

const isSoldByWeight = (data: Partial<{ unit: string }> | undefined) => data?.unit === "kg";

const revalidate = revalidateCollection([TAGS.products]);

export const Products: CollectionConfig = {
  slug: "products",
  labels: { singular: "Товар", plural: "Товари" },
  admin: {
    useAsTitle: "title",
    defaultColumns: ["title", "sku", "priceKopiyky", "stockQuantity", "status"],
    listSearchableFields: ["title", "sku", "barcode"],
    group: "Каталог",
    // «Переглянути» — сторінка на сайті; у чернетки кнопки немає (сторінка була б 404)
    preview: (doc) => productPreviewUrl(doc),
  },
  // Читання — свій доступ з урахуванням 2FA (publishedOrStaff); решту обгортає payload-totp
  custom: PUBLIC_READ_WITHOUT_TOTP,
  access: {
    read: publishedOrStaff,
    create: isStaff,
    update: isStaff,
    delete: isStaff,
  },
  hooks: {
    beforeValidate: [validateSkus],
    beforeChange: [setDerivedFields],
    afterChange: [logStockMovements, ...revalidate.afterChange],
    afterDelete: revalidate.afterDelete,
  },
  fields: [
    { name: "title", type: "text", label: "Назва", required: true },
    slugField("title"),
    {
      name: "status",
      type: "select",
      label: "Статус",
      required: true,
      defaultValue: "draft",
      options: [
        { label: "Чернетка", value: "draft" },
        { label: "Опубліковано", value: "published" },
      ],
      index: true,
      admin: { position: "sidebar" },
    },
    {
      type: "row",
      fields: [
        { name: "sku", type: "text", label: "Артикул", required: true, unique: true, index: true },
        { name: "barcode", type: "text", label: "Штрихкод" },
      ],
    },
    {
      type: "row",
      fields: [
        { name: "brand", type: "relationship", label: "Бренд", relationTo: "brands" },
        {
          name: "category",
          type: "relationship",
          label: "Категорія",
          relationTo: "categories",
          required: true,
          // Сайт бере з товару лише id категорії (назви, шлях, іконку — з кешованого дерева категорій).
          // maxDepth 0: на depth 1 (заради фото) Payload не підставляє категорію окремим запитом
          maxDepth: 0,
        },
      ],
    },
    { name: "animals", type: "relationship", label: "Тварини", relationTo: "animals", hasMany: true },
    { name: "images", type: "upload", label: "Фото", relationTo: "media", hasMany: true },
    { name: "description", type: "richText", label: "Опис" },
    { name: "composition", type: "textarea", label: "Склад" },

    {
      name: "unit",
      type: "select",
      label: "Як продається",
      required: true,
      defaultValue: "piece",
      options: [
        { label: "Поштучно", value: "piece" },
        { label: "На вагу (кг)", value: "kg" },
      ],
    },
    {
      type: "row",
      fields: [
        kopiykyField("priceKopiyky", "Ціна, коп.", {
          required: true,
          description: "У копійках: 129,50 ₴ = 12950. Для товару на вагу — ціна за 1 кг.",
        }),
        kopiykyField("oldPriceKopiyky", "Стара ціна, коп.", {
          description: "Закреслена ціна під час акції. У копійках.",
        }),
      ],
    },
    {
      type: "row",
      admin: { condition: isSoldByWeight },
      fields: [
        {
          name: "minGrams",
          type: "number",
          label: "Мінімум, г",
          defaultValue: DEFAULT_MIN_GRAMS,
          min: MIN_WEIGHT_GRAMS,
          admin: { description: `Не менше ${MIN_WEIGHT_GRAMS} г.` },
        },
        { name: "stepGrams", type: "number", label: "Крок, г (зазвичай 10)", defaultValue: 10, min: 1 },
      ],
    },
    stockQuantityField(),
    {
      name: "variants",
      type: "array",
      label: "Варіанти фасування",
      labels: { singular: "Варіант", plural: "Варіанти" },
      admin: {
        description: "Якщо є варіанти — ціна й залишок беруться з них, а не з полів товару.",
      },
      fields: [
        {
          type: "row",
          fields: [
            { name: "label", type: "text", label: "Фасування", required: true, admin: { placeholder: "400 г" } },
            // Унікальність серед усіх товарів і варіантів перевіряє хук validateSkus
            {
              name: "sku",
              type: "text",
              label: "Артикул",
              required: true,
              index: true,
              // Як Payload робить для unique-полів: копія отримує «- Copy», щоб дублювання не впало
              hooks: { beforeDuplicate: [({ value }) => (value ? `${value} - Copy` : value)] },
            },
          ],
        },
        {
          type: "row",
          fields: [
            kopiykyField("priceKopiyky", "Ціна, коп.", { required: true }),
            kopiykyField("oldPriceKopiyky", "Стара ціна, коп."),
            stockQuantityField(),
          ],
        },
        // Обсяг фасування — для ціни за кг / л на сторінці товару; порожньо — ціна за одиницю не показується
        {
          type: "row",
          fields: [
            {
              name: "packAmount",
              type: "number",
              label: "Обсяг фасування",
              min: 1,
              admin: { description: "У грамах або мілілітрах: 2 кг = 2000, 3,8 л = 3800." },
            },
            {
              name: "packUnit",
              type: "select",
              label: "Одиниця",
              defaultValue: "g",
              options: [
                { label: "г", value: "g" },
                { label: "мл", value: "ml" },
              ],
            },
          ],
        },
      ],
    },

    {
      name: "badges",
      type: "select",
      label: "Бейджі",
      hasMany: true,
      options: [
        { label: "Хіт", value: "hit" },
        { label: "Новинка", value: "new" },
        { label: "Акція", value: "promo" },
      ],
      admin: {
        position: "sidebar",
        // Головна показує хіти лише повними рядами (trimToFullRows): 7 хітів → видно 4
        description: "На головній хіти показуються рядами по 4 — відмічайте 4 або 8 товарів",
      },
    },
    {
      name: "promoLabel",
      type: "text",
      label: "Текст акції",
      admin: { position: "sidebar", placeholder: "3+1" },
    },
    // Похідні поля для фільтрів і сортування каталогу — заповнює хук setDerivedFields
    {
      type: "collapsible",
      label: "Для каталогу (рахується автоматично)",
      admin: { position: "sidebar", initCollapsed: true },
      fields: [
        { name: "minPriceKopiyky", type: "number", label: "Мінімальна ціна, коп.", index: true, admin: { readOnly: true } },
        { name: "inStock", type: "checkbox", label: "В наявності", index: true, admin: { readOnly: true } },
        { name: "hasDiscount", type: "checkbox", label: "Зі знижкою", admin: { readOnly: true } },
        { name: "sortWeight", type: "number", label: "Вага в «популярних»", defaultValue: 0, index: true, admin: { readOnly: true } },
      ],
    },
    {
      name: "seo",
      type: "group",
      label: "SEO",
      fields: [
        { name: "title", type: "text", label: "Заголовок" },
        { name: "description", type: "textarea", label: "Опис" },
      ],
    },
  ],
};
