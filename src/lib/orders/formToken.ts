// Токен форми оформлення: час рендера сторінки, підписаний секретом сервера.
// Бот, що шле POST одразу, не підробить старіший час — підпис не зійдеться. Лише для сервера (node:crypto).

import { createHmac, timingSafeEqual } from "node:crypto";

/** Людина не заповнить ім'я, телефон і доставку швидше */
export const MIN_FILL_MS = 2000;

const PURPOSE = "checkout-form";

/** Секрет підпису — той самий PAYLOAD_SECRET (окрема мета в підписі не дає сплутати з токенами Payload) */
export function formTokenSecret(): string {
  const secret = process.env.PAYLOAD_SECRET;
  if (!secret) throw new Error("PAYLOAD_SECRET не задано");
  return secret;
}

const sign = (secret: string, issuedAt: number) => createHmac("sha256", secret).update(`${PURPOSE}:${issuedAt}`).digest("base64url");

export function issueFormToken(secret: string, now: number): string {
  return `${now}.${sign(secret, now)}`;
}

/** Токен для сторінки /checkout — час поточного запиту */
export const issueCheckoutFormToken = (): string => issueFormToken(formTokenSecret(), Date.now());

export type FormTokenCheck = "ok" | "bad_token" | "too_fast";

export function checkFormToken(token: string, secret: string, now: number, minFillMs = MIN_FILL_MS): FormTokenCheck {
  const [issued, signature] = token.split(".");
  const issuedAt = Number(issued);
  if (!signature || !/^\d+$/.test(issued ?? "") || !Number.isSafeInteger(issuedAt)) return "bad_token";

  const expected = Buffer.from(sign(secret, issuedAt));
  const actual = Buffer.from(signature);
  if (actual.length !== expected.length || !timingSafeEqual(actual, expected)) return "bad_token";

  // Час із майбутнього (розсинхрон годинників між інстансами) теж вважаємо «щойно»
  return now - issuedAt < minFillMs ? "too_fast" : "ok";
}
