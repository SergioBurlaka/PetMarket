// Ліміт спроб входу й відновлення пароля персоналу за IP. Блокування акаунта (Users.auth) рахує
// спроби на один email і не стримує перебір багатьох email з одного IP — це робить цей ліміт.
// Викликає src/proxy.ts; тут — чиста логіка, щоб її можна було перевірити тестами.

import { createMemoryRateLimiter, type RateLimiter } from "./rateLimit";

const MINUTE_MS = 60 * 1000;

/** Ендпоінти payload-totp: перевірка коду при вході й перший код при налаштуванні */
export const TOTP_VERIFY_PATH = "/api/verify-totp";
export const TOTP_SETUP_PATH = "/api/setup-totp";

/** Ендпоінти Payload, які обмежуємо (лише POST), і ліміти на них */
export const STAFF_AUTH_LIMITS = {
  "/api/users/login": { limit: 10, windowMs: 15 * MINUTE_MS },
  "/api/users/forgot-password": { limit: 5, windowMs: 60 * MINUTE_MS },
  // Код 2FA (payload-totp): плагін сам блокує акаунт після 5 невірних кодів, а цей ліміт стримує
  // перебір з одного IP. setup-totp плагін не рахує — тут рахуємо обидва
  [TOTP_VERIFY_PATH]: { limit: 10, windowMs: 15 * MINUTE_MS },
  [TOTP_SETUP_PATH]: { limit: 10, windowMs: 15 * MINUTE_MS },
} as const;

/** Ендпоінт 2FA? Для них 429 — у форматі форм payload-totp: тост показується лише з `message` */
export function isTotpPath(pathname: string): boolean {
  const path = pathname.replace(/\/+$/, "");
  return path === TOTP_VERIFY_PATH || path === TOTP_SETUP_PATH;
}

/**
 * Обмежений шлях в іншому регістрі (`/api/VERIFY-TOTP`, `/api/users/Login`)? Matcher proxy чутливий
 * до регістру, а Payload шукає ендпоінти без нього — такий запит обійшов би ліміт. Payload на нього
 * відповідає 404 (хук `beforeOperation` у users і обгортка ендпоінтів 2FA), тож лишається лише
 * канонічний шлях, який рахує proxy.
 */
export function isNonCanonicalStaffAuthPath(pathname: string): boolean {
  const path = pathname.replace(/\/+$/, "");
  const lower = path.toLowerCase();
  return lower !== path && Object.hasOwn(STAFF_AUTH_LIMITS, lower);
}

export type StaffAuthLimits =Record<string, { limit: number; windowMs: number }>;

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
