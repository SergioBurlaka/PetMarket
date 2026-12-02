// Параметри проксі /np/* з URL браузера — перевірка до звернення в НП.

import { z } from "zod";

import { NP_CITY_QUERY_MIN, NP_QUERY_MAX, NP_REF_PATTERN, npQuery } from "./query";
import { WAREHOUSE_KINDS, type WarehouseKind } from "./warehouses";

// Довжина — після очищення (npQuery): «!!» чи пробіли не мають проходити як запит з 2 символів
const queryText = (min: number) =>
  z
    .string()
    .max(NP_QUERY_MAX * 2)
    .refine((q) => npQuery(q).length >= min && q.trim().length <= NP_QUERY_MAX);

const citiesParamsSchema = z.object({ q: queryText(NP_CITY_QUERY_MIN) });

const warehousesParamsSchema = z.object({
  cityRef: z.string().regex(NP_REF_PATTERN),
  kind: z.enum(WAREHOUSE_KINDS as [WarehouseKind, ...WarehouseKind[]]),
  q: queryText(0).default(""),
});

const fromSearch = (params: URLSearchParams) => Object.fromEntries([...params.entries()]);

/** ?q= — від 2 до 50 символів; інше — null (400) */
export function parseCitiesParams(params: URLSearchParams): { q: string } | null {
  const parsed = citiesParamsSchema.safeParse(fromSearch(params));
  return parsed.success ? parsed.data : null;
}

/** ?cityRef=<GUID>&kind=branch|postomat&q= (q необов'язковий, до 50 символів); інше — null (400) */
export function parseWarehousesParams(
  params: URLSearchParams,
): { cityRef: string; kind: WarehouseKind; q: string } | null {
  const parsed = warehousesParamsSchema.safeParse(fromSearch(params));
  return parsed.success ? { ...parsed.data, cityRef: parsed.data.cityRef.toLowerCase() } : null;
}
