// Виклик API Нової Пошти — лише на сервері. Ключ береться з NP_API_KEY і не потрапляє
// ні в браузер, ні в повідомлення помилок, ні в логи.
// Документація: https://developers.novaposhta.ua/ (POST { apiKey, modelName, calledMethod, methodProperties }).
// Модуль імпортують лише Route Handlers і server action; NP_API_KEY без префікса NEXT_PUBLIC_,
// тож Next не вбудовує його в клієнтський бандл навіть при помилковому імпорті.

import { z } from "zod";

const DEFAULT_API_URL = "https://api.novaposhta.ua/v2.0/json/";
/** Скільки чекати відповідь НП: довше — покупець побачить ручні поля */
export const NP_TIMEOUT_MS = 5000;

/** Будь-яка невдача НП: мережа, таймаут, HTTP-помилка, success: false, неочікуваний формат */
export class NovaPoshtaError extends Error {
  constructor(
    readonly reason: "network" | "timeout" | "http" | "api" | "format",
    message: string,
  ) {
    super(message);
    this.name = "NovaPoshtaError";
  }
}

const envelopeSchema = z.object({
  success: z.boolean(),
  data: z.array(z.unknown()),
  errors: z.array(z.string()).optional(),
  info: z.unknown().optional(),
});

export type NpEnvelope = z.output<typeof envelopeSchema>;

/**
 * Виклик методу НП. Повертає конверт відповіді (data — ще не перевірені записи:
 * їх розбирають схеми в cities.ts / warehouses.ts). Невдача — NovaPoshtaError без ключа в тексті.
 */
export async function callNovaPoshta(
  modelName: string,
  calledMethod: string,
  methodProperties: Record<string, string>,
): Promise<NpEnvelope> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), NP_TIMEOUT_MS);
  let response: Response;
  try {
    response = await fetch(process.env.NP_API_URL || DEFAULT_API_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ apiKey: process.env.NP_API_KEY ?? "", modelName, calledMethod, methodProperties }),
      signal: controller.signal,
      cache: "no-store",
    });
  } catch (error) {
    if (controller.signal.aborted) throw new NovaPoshtaError("timeout", `${calledMethod}: таймаут`);
    throw new NovaPoshtaError("network", `${calledMethod}: ${(error as Error).name}`);
  } finally {
    clearTimeout(timer);
  }
  if (!response.ok) throw new NovaPoshtaError("http", `${calledMethod}: HTTP ${response.status}`);

  const parsed = envelopeSchema.safeParse(await response.json().catch(() => null));
  if (!parsed.success) throw new NovaPoshtaError("format", `${calledMethod}: неочікувана відповідь`);
  // Тексти помилок НП не містять ключа — їх можна логувати
  if (!parsed.data.success) throw new NovaPoshtaError("api", `${calledMethod}: ${(parsed.data.errors ?? []).join("; ")}`);
  return parsed.data;
}

/** totalCount з info відповіді getWarehouses; немає — null */
export function totalCountOf(info: unknown): number | null {
  const n = (info as { totalCount?: unknown } | null)?.totalCount;
  return typeof n === "number" && Number.isInteger(n) && n >= 0 ? n : null;
}
