// /healthz — перевірка стану для Docker (HEALTHCHECK) і deploy.sh: сервер живий і БД відповідає.
// Лише { ok }, без даних і без кешу. Шлях зарезервовано для тварин (src/lib/reservedSlugs.ts).

import config from "@payload-config";
import { connection } from "next/server";
import { getPayload } from "payload";

const NO_STORE = { "Cache-Control": "no-store" };

export async function GET() {
  await connection();
  try {
    const payload = await getPayload({ config });
    // Найлегший запит через Payload: лічильник без документів
    await payload.count({ collection: "stores" });
    return Response.json({ ok: true }, { headers: NO_STORE });
  } catch (error) {
    console.error("[healthz] БД не відповідає:", error instanceof Error ? error.message : error);
    return Response.json({ ok: false }, { status: 503, headers: NO_STORE });
  }
}
