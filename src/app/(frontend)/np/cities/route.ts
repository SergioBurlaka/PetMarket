// GET /np/cities?q=запор → { items: City[] } — підказки міст для оформлення (проксі до НП)

import { parseCitiesParams } from "@/lib/novaPoshta/params";
import { searchCities } from "@/lib/novaPoshta/service";

import { npProxy } from "../npProxy";

export function GET(request: Request): Promise<Response> {
  return npProxy(request, parseCitiesParams, async ({ q }) => ({ items: await searchCities(q) }));
}
