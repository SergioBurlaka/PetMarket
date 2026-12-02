"use server";

// Server action оформлення — публічний POST-ендпоінт. Тут лише вхід (IP, час) і залежності;
// перевірки, ціни й створення — у createOrder (src/lib/orders/createOrder.ts, покрито тестами).

import { headers } from "next/headers";

import { clientIpFrom, trustedProxyHops } from "@/lib/clientIp";
import { findWarehouse } from "@/lib/novaPoshta/service";
import { createOrder, type PlaceOrderResult } from "@/lib/orders/createOrder";
import { formTokenSecret } from "@/lib/orders/formToken";
import { findOffers, findOrderByKey, findStoreAddress, insertOrder } from "@/lib/queries/checkout";
import { createMemoryRateLimiter } from "@/lib/rateLimit";

// 5 спроб оформлення на 10 хв з одного IP. Реалізація в пам'яті процесу — див. технічний борг у README
const rateLimiter = createMemoryRateLimiter({ limit: 5, windowMs: 10 * 60 * 1000 });

export async function placeOrder(input: unknown): Promise<PlaceOrderResult> {
  const h = await headers();
  return createOrder(
    input,
    { ip: clientIpFrom((name) => h.get(name), trustedProxyHops(process.env.TRUSTED_PROXY_HOPS)), now: Date.now() },
    {
      secret: formTokenSecret(),
      rateLimiter,
      findOffers,
      findStoreAddress,
      findNpWarehouse: findWarehouse,
      findOrderByKey,
      insertOrder,
      // Без IP, імені й телефону — лише причина, щоб бачити, чи не ріже фільтр живих покупців
      logRejected: (reason) => console.warn("[checkout] rejected", { reason }),
      logError: (error) => console.error("[checkout] failed", error instanceof Error ? error.message : error),
    },
  );
}
