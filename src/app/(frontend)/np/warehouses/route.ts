// GET /np/warehouses?cityRef=…&kind=branch|postomat&q=12 → { items: Warehouse[], total } (проксі до НП).
// Фільтр за видом і пошук — на сервері; не більше 50 пунктів, точний номер першим.

import { parseWarehousesParams } from "@/lib/novaPoshta/params";
import { searchWarehouses } from "@/lib/novaPoshta/service";

import { npProxy } from "../npProxy";

export function GET(request: Request): Promise<Response> {
  return npProxy(request, parseWarehousesParams, ({ cityRef, kind, q }) => searchWarehouses(cityRef, kind, q));
}
