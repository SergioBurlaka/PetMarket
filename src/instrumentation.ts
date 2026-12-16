// Next викликає register() один раз при старті сервера. У продакшені (Node, не next build) —
// перевірки налаштувань і міграції до першого запиту: src/instrumentation-node.ts.

export async function register() {
  if (process.env.NODE_ENV !== "production") return;
  // next build теж завантажує цей файл — збирання не ходить у БД
  if (process.env.NEXT_PHASE === "phase-production-build") return;
  // Імпорт під цією умовою Next вирізає з Edge-збірки (рекомендований спосіб для Node-коду)
  if (process.env.NEXT_RUNTIME === "nodejs") {
    const { startProductionServer } = await import("./instrumentation-node");
    await startProductionServer();
  }
}
