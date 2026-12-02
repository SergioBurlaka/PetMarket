// Населені пункти НП: Address.searchSettlements → City. Лише чистий розбір відповіді (тести — на фікстурах).

import { z } from "zod";

export type City = {
  /** DeliveryCity — саме цей Ref потрібен для getWarehouses */
  ref: string;
  /** «Запоріжжя» */
  name: string;
  /** Область без слова «обл.»: «Запорізька» */
  area: string;
  /** Район, якщо є: «Запорізький» */
  region?: string;
  /** «м.», «смт», «с.» */
  type: string;
};

/** Скільки населених пунктів просити в НП */
export const CITY_SEARCH_LIMIT = 20;

const addressSchema = z.object({
  DeliveryCity: z.string().min(1),
  MainDescription: z.string().min(1),
  Area: z.string(),
  Region: z.string().optional(),
  SettlementTypeCode: z.string(),
  Warehouses: z.number(),
});

const settlementsDataSchema = z.array(z.object({ Addresses: z.array(z.unknown()) }));

/**
 * Записи data відповіді searchSettlements → міста. Пункти без відділень і поштоматів НП відкидаються
 * (туди не відправити), зіпсовані записи — теж; повтори одного DeliveryCity — один рядок.
 */
export function citiesFromSettlements(data: unknown[]): City[] {
  const parsed = settlementsDataSchema.safeParse(data);
  if (!parsed.success) return [];
  const seen = new Set<string>();
  const cities: City[] = [];
  for (const raw of parsed.data.flatMap((d) => d.Addresses)) {
    const a = addressSchema.safeParse(raw);
    if (!a.success || a.data.Warehouses <= 0 || seen.has(a.data.DeliveryCity)) continue;
    seen.add(a.data.DeliveryCity);
    cities.push({
      ref: a.data.DeliveryCity,
      name: a.data.MainDescription,
      area: a.data.Area,
      ...(a.data.Region ? { region: a.data.Region } : {}),
      type: a.data.SettlementTypeCode,
    });
  }
  return cities;
}
