// Перерахунок замовлення за цінами з бази й порівняння з тим, що бачив покупець.
// Сума позиції: поштучно — ціна × кількість; на вагу — weightTotalKopiyky (та сама функція, що на сторінці товару).

import { MAX_QUANTITY } from "../cart/cart";
import { normalizeGrams, weightTotalKopiyky } from "../weight";
import type { SkuOffer } from "./offers";
import type { OrderLineInput } from "./schema";

/** Що змінилось у позиції відносно кошика покупця */
export type LineChange =
  | { sku: string; change: "price"; oldPriceKopiyky: number; newPriceKopiyky: number }
  | { sku: string; change: "unavailable" }
  /** Кількість чи вага поза правилами товару (змінився мінімум чи крок) — виправлене значення й чинні правила ваги */
  | { sku: string; change: "amount"; amount: number; minGrams: number; stepGrams: number };

export type PricedLine = {
  offer: SkuOffer;
  /** Штуки або грами */
  amount: number;
  totalKopiyky: number;
  /** Залишку не вистачає на замовлене — менеджер уточнить строк */
  preorder: boolean;
};

export type PricedOrder = { lines: PricedLine[]; changes: LineChange[]; totalKopiyky: number };

/** Кількість у межах правил: 1…MAX_QUANTITY шт; вага — мінімум…10 кг, кратна кроку */
export function allowedAmount(offer: SkuOffer, amount: number): number {
  return offer.unit === "kg" ? normalizeGrams(amount, offer) : Math.min(MAX_QUANTITY, Math.max(1, Math.round(amount)));
}

export const lineTotal = (offer: SkuOffer, amount: number): number =>
  offer.unit === "kg" ? weightTotalKopiyky(offer.priceKopiyky, amount) : offer.priceKopiyky * amount;

export function priceOrder(lines: OrderLineInput[], offers: Map<string, SkuOffer>): PricedOrder {
  const priced: PricedLine[] = [];
  const changes: LineChange[] = [];

  for (const line of lines) {
    const offer = offers.get(line.sku);
    if (!offer) {
      changes.push({ sku: line.sku, change: "unavailable" });
      continue;
    }
    if (offer.priceKopiyky !== line.seenPriceKopiyky) {
      changes.push({ sku: line.sku, change: "price", oldPriceKopiyky: line.seenPriceKopiyky, newPriceKopiyky: offer.priceKopiyky });
    }
    const amount = allowedAmount(offer, line.amount);
    if (amount !== line.amount) {
      changes.push({ sku: line.sku, change: "amount", amount, minGrams: offer.minGrams, stepGrams: offer.stepGrams });
    }

    priced.push({ offer, amount, totalKopiyky: lineTotal(offer, amount), preorder: offer.stockQuantity < amount });
  }

  return { lines: priced, changes, totalKopiyky: priced.reduce((sum, l) => sum + l.totalKopiyky, 0) };
}
