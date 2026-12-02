"use server";

// Актуальні ціни й наявність для кошика: браузер надсилає лише артикули, усе інше — з бази.

import { z } from "zod";

import { type CartQuoteLine, quoteLines } from "@/lib/orders/offers";
import { MAX_ORDER_LINES } from "@/lib/orders/schema";
import { findOffers } from "@/lib/queries/checkout";

const skusSchema = z.array(z.string().trim().min(1).max(100)).max(MAX_ORDER_LINES);

export async function quoteCart(skus: unknown): Promise<CartQuoteLine[] | null> {
  const parsed = skusSchema.safeParse(skus);
  if (!parsed.success) return null;
  return quoteLines(parsed.data, await findOffers(parsed.data));
}
