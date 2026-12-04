// Next викликає register() один раз при старті сервера. У продакшені ініціалізуємо Payload
// одразу, а не на першому запиті: при ініціалізації він застосовує невиконані міграції
// (prodMigrations, src/payload.config.ts). Міграція впала — процес завершується з помилкою,
// і це видно в логах контейнера, а не в першого покупця.

export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  if (process.env.NODE_ENV !== "production") return;
  // next build теж завантажує цей файл — збирання не ходить у БД
  if (process.env.NEXT_PHASE === "phase-production-build") return;

  const { getPayload } = await import("payload");
  const { default: config } = await import("@payload-config");
  await getPayload({ config });
}
