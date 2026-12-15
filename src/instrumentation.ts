// Next викликає register() один раз при старті сервера. У продакшені тут:
// 1) перевірки налаштувань (src/lib/startupChecks.ts) — слабкий секрет чи http-адреса зупиняють старт;
// 2) ініціалізація Payload одразу, а не на першому запиті: при ініціалізації він застосовує невиконані
//    міграції (prodMigrations, src/payload.config.ts).
// Помилка будь-якого кроку завершує процес з кодом 1 явно: standalone-сервер Next лише пише
// «Failed to prepare server» і далі приймає запити (кожен — з помилкою). А так контейнер
// перезапускається по колу з причиною в логах, і це видно одразу, а не в першого покупця.

export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  if (process.env.NODE_ENV !== "production") return;
  // next build теж завантажує цей файл — збирання не ходить у БД
  if (process.env.NEXT_PHASE === "phase-production-build") return;

  try {
    const { startupChecks } = await import("@/lib/startupChecks");
    const { errors, warnings } = startupChecks(process.env);
    for (const warning of warnings) console.warn(`[startup] ${warning}`);
    if (errors.length > 0) throw new Error(`Застосунок не запущено:\n- ${errors.join("\n- ")}`);

    const { getPayload } = await import("payload");
    const { default: config } = await import("@payload-config");
    await getPayload({ config });
  } catch (error) {
    console.error("[startup]", error instanceof Error ? error.message : error);
    process.exit(1);
  }
}
