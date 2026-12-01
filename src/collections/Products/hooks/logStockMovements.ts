import type { CollectionAfterChangeHook } from "payload";

import { computeStockChanges } from "@/lib/stock";
import type { Product } from "@/payload-types";

/**
 * Записує в stockMovements кожну зміну залишку товару чи фасування
 * разом із користувачем, який її зробив. Початковий залишок нового товару
 * рухом не вважається — лише зміни існуючого.
 */
export const logStockMovements: CollectionAfterChangeHook<Product> = async ({
  doc,
  previousDoc,
  operation,
  req,
}) => {
  if (operation !== "update") return doc;

  for (const change of computeStockChanges(previousDoc, doc)) {
    await req.payload.create({
      collection: "stockMovements",
      data: {
        product: doc.id,
        productTitle: doc.title,
        productSku: doc.sku,
        variantSku: change.variantSku,
        delta: change.delta,
        quantityAfter: change.quantityAfter,
        reason: "manual",
        user: req.user?.collection === "users" ? req.user.id : null,
      },
      // Журнал закритий для створення через API — пише лише цей хук.
      // Той самий req = та сама транзакція, що й збереження товару.
      overrideAccess: true,
      req,
    });
  }
  return doc;
};
