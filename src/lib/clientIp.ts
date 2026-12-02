// IP клієнта для ліміту запитів. Перший елемент X-Forwarded-For задає сам клієнт — довіряти йому не можна:
// бот підставляв би щоразу новий IP. Довіряємо лише запису останнього відомого проксі:
// елемент XFF на позиції «trustedHops з кінця» (nginx з proxy_add_x_forwarded_for, балансувальник хостингу).
// Скільки проксі перед застосунком — TRUSTED_PROXY_HOPS у .env (за замовчуванням 1).

export const DEFAULT_TRUSTED_PROXY_HOPS = 1;

export function trustedProxyHops(raw: string | undefined): number {
  const n = Number(raw);
  return Number.isInteger(n) && n >= 0 ? n : DEFAULT_TRUSTED_PROXY_HOPS;
}

/** `get` — читання заголовка (Headers.get); 0 проксі — заголовкам не довіряємо, ліміт спільний */
export function clientIpFrom(get: (name: string) => string | null, hops: number): string {
  if (hops === 0) return "direct";
  const chain = (get("x-forwarded-for") ?? "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  if (chain.length >= hops) return chain[chain.length - hops];
  // Ланцюжок коротший, ніж мав бути, — запит прийшов не через проксі; X-Real-IP виставляє сам проксі
  return get("x-real-ip")?.trim() || "unknown";
}
