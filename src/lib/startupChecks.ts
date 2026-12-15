// Перевірки налаштувань при старті в production (викликає src/instrumentation.ts).
// Помилка — процес не стартує: краще контейнер, що перезапускається з причиною в лозі, ніж
// адмінка зі слабким секретом чи сайт на http. У повідомленнях — лише назви змінних, без значень.

type Env = Record<string, string | undefined>;

export const MIN_PAYLOAD_SECRET_LENGTH = 32;

export type StartupCheckResult = { errors: string[]; warnings: string[] };

export function startupChecks(env: Env): StartupCheckResult {
  const errors: string[] = [];
  const warnings: string[] = [];

  // Секретом підписуються сесії персоналу й токен форми замовлення
  const secret = env.PAYLOAD_SECRET ?? "";
  if (secret.length < MIN_PAYLOAD_SECRET_LENGTH) {
    errors.push(`PAYLOAD_SECRET коротший за ${MIN_PAYLOAD_SECRET_LENGTH} символи — згенеруйте новий: openssl rand -hex 32.`);
  }

  // Локальна перевірка прод-стеку на http://localhost — лише з явним дозволом
  const siteUrl = env.SITE_URL?.trim() ?? "";
  if (!siteUrl.startsWith("https://") && env.ALLOW_INSECURE_SITE_URL !== "1") {
    errors.push("SITE_URL має починатися з https:// (для локальної перевірки прод-стеку — ALLOW_INSECURE_SITE_URL=1).");
  }

  if (!env.SMTP_HOST?.trim()) {
    warnings.push("Пошта не налаштована (SMTP_HOST порожній): листи відновлення пароля персоналу не надсилаються.");
  }

  return { errors, warnings };
}
