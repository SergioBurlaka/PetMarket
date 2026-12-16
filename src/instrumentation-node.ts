// Старт сервера в продакшені — лише в Node-рантаймі (підключає src/instrumentation.ts).
// Окремий файл: Next збирає instrumentation.ts ще й для Edge і попереджає про process.exit,
// а сюди Edge-збірка не заходить — імпорт стоїть під перевіркою NEXT_RUNTIME.
// 1) перевірки налаштувань (src/lib/startupChecks.ts) — слабкий секрет чи http-адреса зупиняють старт;
// 2) ініціалізація Payload одразу, а не на першому запиті: при ініціалізації він застосовує невиконані
//    міграції (prodMigrations, src/payload.config.ts).
// Помилка будь-якого кроку завершує процес з кодом 1 явно: standalone-сервер Next лише пише
// «Failed to prepare server» і далі приймає запити (кожен — з помилкою). А так контейнер
// перезапускається по колу з причиною в логах, і це видно одразу, а не в першого покупця.

export async function startProductionServer() {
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
