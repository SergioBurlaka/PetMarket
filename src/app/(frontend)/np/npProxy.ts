// Спільне для проксі Нової Пошти (/np/cities, /np/warehouses): ліміт за IP і відповіді.
// Браузер не ходить у НП напряму: ключ лишається на сервері, відповіді кешуються (src/lib/novaPoshta/service.ts).

import { clientIpFrom, trustedProxyHops } from "@/lib/clientIp";
import { NovaPoshtaError } from "@/lib/novaPoshta/client";
import { createMemoryRateLimiter } from "@/lib/rateLimit";

// 60 запитів на хвилину з IP на обидва ендпоінти разом: combobox шле запит не частіше раз на 300 мс
const rateLimiter = createMemoryRateLimiter({ limit: 60, windowMs: 60 * 1000 });

const json = (body: unknown, status: number, headers: Record<string, string> = {}) =>
  Response.json(body, { status, headers: { "Cache-Control": "no-store", ...headers } });

/**
 * Обробити запит до проксі: ліміт → параметри → пошук. Помилка НП — 503 без подробиць
 * (браузер покаже ручні поля); у лог — лише причина й метод (у тексті помилки ключа нема).
 */
export async function npProxy<P>(
  request: Request,
  parse: (params: URLSearchParams) => P | null,
  search: (params: P) => Promise<unknown>,
): Promise<Response> {
  const ip = clientIpFrom((name) => request.headers.get(name), trustedProxyHops(process.env.TRUSTED_PROXY_HOPS));
  const limit = await rateLimiter.hit(ip, Date.now());
  if (!limit.allowed) {
    return json({ error: "rate_limited" }, 429, { "Retry-After": String(Math.ceil(limit.retryAfterMs / 1000)) });
  }

  const params = parse(new URL(request.url).searchParams);
  if (!params) return json({ error: "bad_request" }, 400);

  try {
    const body = await search(params);
    // Браузер може сам повторно використати відповідь 5 хв (той самий запит при поверненні до поля)
    return json(body, 200, { "Cache-Control": "public, max-age=300" });
  } catch (error) {
    const reason = error instanceof NovaPoshtaError ? `${error.reason}: ${error.message}` : "unexpected";
    console.warn("[np] unavailable", { reason });
    return json({ error: "np_unavailable" }, 503);
  }
}
