import type { CollectionBeforeChangeHook } from "payload";

import { deriveProductFields } from "@/lib/productDerived";
import type { Product } from "@/payload-types";

/**
 * Перед збереженням перераховує похідні поля (мінімальна ціна, наявність, знижка, вага
 * сортування) — каталог фільтрує й сортує за ними в SQL. Руками в адмінці не редагуються.
 */
export const setDerivedFields: CollectionBeforeChangeHook<Product> = ({ data, originalDoc }) => {
  // При частковому оновленні відсутні поля беремо з документа, що вже є
  const merged = { ...originalDoc, ...data } as Product;
  return { ...data, ...deriveProductFields(merged) };
};
