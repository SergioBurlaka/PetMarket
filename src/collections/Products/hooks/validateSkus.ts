import { type CollectionBeforeValidateHook, ValidationError } from "payload";

import { collectSkus, findSkuConflicts, normalizeSku, skuConflictMessage } from "@/lib/skus";
import type { Product } from "@/payload-types";

/**
 * Глобальна унікальність артикулів: sku товару й кожного варіанта не повторюється
 * ні в інших товарах (їхніх sku та варіантах), ні всередині самого товару.
 * unique-індекс на products.sku ловить лише збіг sku↔sku, тому решту перевіряємо тут.
 *
 * Обмеження: перевірка «знайти, потім записати» не захищає від двох одночасних збережень
 * з тим самим новим артикулом варіанта в різних транзакціях — обидва можуть пройти.
 * Для трьох магазинів і кількох менеджерів це прийнятний ризик; sku↔sku гарантує індекс.
 */
export const validateSkus: CollectionBeforeValidateHook<Product> = async ({ data, originalDoc, req }) => {
  if (!data) return data;

  // Прибираємо пробіли по краях, щоб «CAT-1 » і «CAT-1» не стали різними артикулами
  if (typeof data.sku === "string") data.sku = normalizeSku(data.sku);
  data.variants?.forEach((variant) => {
    if (typeof variant.sku === "string") variant.sku = normalizeSku(variant.sku);
  });

  // При частковому оновленні (напр. лише залишок) беремо відсутні поля зі збереженого документа
  const product = {
    id: originalDoc?.id,
    title: data.title ?? originalDoc?.title,
    sku: data.sku ?? originalDoc?.sku,
    variants: data.variants ?? originalDoc?.variants,
  };
  const skus = collectSkus(product).map(({ sku }) => sku);
  if (skus.length === 0) return data;

  const { docs: candidates } = await req.payload.find({
    collection: "products",
    where: {
      and: [
        ...(product.id ? [{ id: { not_equals: product.id } }] : []),
        { or: [{ sku: { in: skus } }, { "variants.sku": { in: skus } }] },
      ],
    },
    select: { title: true, sku: true, variants: true },
    depth: 0,
    pagination: false,
    // Перевірка службова: шукаємо і серед чернеток, незалежно від прав поточного користувача
    overrideAccess: true,
    req,
  });

  const conflicts = findSkuConflicts(product, candidates);
  if (conflicts.length > 0) {
    throw new ValidationError({
      collection: "products",
      errors: conflicts.map((conflict) => ({ path: conflict.path, message: skuConflictMessage(conflict) })),
      req,
    });
  }
  return data;
};
