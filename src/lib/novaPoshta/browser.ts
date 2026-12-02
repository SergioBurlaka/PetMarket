// Запити браузера до проксі /np/* (не до НП напряму — ключ лише на сервері).
// 503 або мережа недоступна — «unavailable»: форма переходить на ручні поля.
// Інша помилка (ліміт, зіпсований запит) — «error»: пошук можна повторити, ручні поля не потрібні.

import type { City } from "./cities";
import type { Warehouse, WarehouseKind } from "./warehouses";

export type NpResult<T> = { status: "ok"; data: T } | { status: "unavailable" } | { status: "error" };

export type CitiesResponse = { items: City[] };
export type WarehousesResponse = { items: Warehouse[]; total: number; partial: boolean };

export const citiesUrl = (q: string) => `/np/cities?${new URLSearchParams({ q })}`;

export const warehousesUrl = (cityRef: string, kind: WarehouseKind, q: string) =>
  `/np/warehouses?${new URLSearchParams({ cityRef, kind, ...(q ? { q } : {}) })}`;

/** GET до проксі; скасування (AbortController) — кидає далі, щоб застарілий запит нічого не оновив */
export async function fetchNp<T>(url: string, signal?: AbortSignal): Promise<NpResult<T>> {
  let response: Response;
  try {
    response = await fetch(url, { signal });
  } catch (error) {
    if (signal?.aborted) throw error;
    return { status: "unavailable" };
  }
  if (response.status === 503) return { status: "unavailable" };
  if (!response.ok) return { status: "error" };
  try {
    return { status: "ok", data: (await response.json()) as T };
  } catch {
    return { status: "error" };
  }
}
