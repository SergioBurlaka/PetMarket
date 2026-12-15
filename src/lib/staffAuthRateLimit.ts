// Ліміт спроб входу й відновлення пароля персоналу за IP. Блокування акаунта (Users.auth) рахує
// спроби на один email і не стримує перебір багатьох email з одного IP — це робить цей ліміт.
// Викликає src/proxy.ts; тут — чиста логіка, щоб її можна було перевірити тестами.

import { createMemoryRateLimiter, type RateLimiter } from "./rateLimit";

const MINUTE_MS = 60 * 1000;

/** Ендпоінти Payload, які обмежуємо (лише POST), і ліміти на них */
export const STAFF_AUTH_LIMITS = {
  "/api/users/login": { limit: 10, windowMs: 15 * MINUTE_MS },
  "/api/users/forgot-password": { limit: 5, windowMs: 60 * MINUTE_MS },
} as const;

export type StaffAuthLimits = Record<string, { limit: number; windowMs: number }>;

/** `null` — запит пропускаємо; інакше — через скільки секунд можна знову (для `Retry-After`) */
export type StaffAuthCheck = (method: string, pathname: string, ip: string, now: number) => Promise<{ retryAfterSec: number } | null>;

export function createStaffAuthRateLimit(limits: StaffAuthLimits = STAFF_AUTH_LIMITS): StaffAuthCheck {
  // Окремий лічильник на кожен ендпоінт: спроби входу не з'їдають ліміт відновлення пароля
  const limiters = new Map<string, RateLimiter>(
    Object.entries(limits).map(([path, options]) => [path, createMemoryRateLimiter(options)]),
  );

  return async (method, pathname, ip, now) => {
    if (method !== "POST") return null;
    const limiter = limiters.get(pathname.replace(/\/+$/, ""));
    if (!limiter) return null;
    const { allowed, retryAfterMs } = await limiter.hit(ip, now);
    return allowed ? null : { retryAfterSec: Math.max(1, Math.ceil(retryAfterMs / 1000)) };
  };
}

/** Текст для тосту адмінки: «Забагато спроб. Спробуйте за 14 хв.» */
export function tooManyAttemptsMessage(retryAfterSec: number): string {
  const minutes = Math.max(1, Math.ceil(retryAfterSec / 60));
  return `Забагато спроб. Спробуйте за ${minutes} хв.`;
}
