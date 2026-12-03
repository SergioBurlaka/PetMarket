// Надсилання повідомлення в Telegram через Bot API (sendMessage).
// Токен — частина URL запиту, тому в лог і в текст помилки потрапляють лише код відповіді й description.

/** Скільки чекаємо відповіді Telegram */
export const TELEGRAM_TIMEOUT_MS = 10_000;
/** Пауза перед єдиним повтором (мережева помилка, 5xx) */
export const TELEGRAM_RETRY_DELAY_MS = 2_000;
/** 429: чекаємо, скільки просить Telegram, але не довше — покупця вже відпустили, затримки не накопичуємо */
export const TELEGRAM_MAX_RETRY_AFTER_MS = 10_000;

export type TelegramOptions = {
  token: string;
  chatId: string;
  fetch?: typeof fetch;
  /** Підміняється в тестах, щоб не чекати секунди */
  sleep?: (ms: number) => Promise<void>;
};

/** Помилка без токена й URL: «Telegram 403: Forbidden: bot was kicked…», «тайм-аут» */
export class TelegramError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "TelegramError";
  }
}

const defaultSleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

type TelegramResponse = { ok?: boolean; description?: string; parameters?: { retry_after?: number } };

/** Результат однієї спроби: успіх, або помилка з паузою до повтору (null — не повторювати) */
type Attempt = { ok: true } | { ok: false; error: TelegramError; retryInMs: number | null };

async function attempt(text: string, { token, chatId, fetch: fetchFn = fetch }: TelegramOptions): Promise<Attempt> {
  let response: Response;
  try {
    response = await fetchFn(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ chat_id: chatId, text, parse_mode: "HTML", link_preview_options: { is_disabled: true } }),
      signal: AbortSignal.timeout(TELEGRAM_TIMEOUT_MS),
    });
  } catch (error) {
    // Тайм-аут не повторюємо: запит міг дійти, і повтор надіслав би друге повідомлення
    if (error instanceof Error && error.name === "TimeoutError") {
      return { ok: false, error: new TelegramError("тайм-аут"), retryInMs: null };
    }
    return { ok: false, error: new TelegramError("мережева помилка"), retryInMs: TELEGRAM_RETRY_DELAY_MS };
  }

  const body = (await response.json().catch(() => ({}))) as TelegramResponse;
  if (response.ok && body.ok !== false) return { ok: true };

  const description = typeof body.description === "string" ? body.description.slice(0, 200) : response.statusText;
  const error = new TelegramError(`Telegram ${response.status}: ${description}`);
  if (response.status === 429) {
    const retryAfterMs = (body.parameters?.retry_after ?? 0) * 1000;
    return { ok: false, error, retryInMs: Math.min(Math.max(retryAfterMs, TELEGRAM_RETRY_DELAY_MS), TELEGRAM_MAX_RETRY_AFTER_MS) };
  }
  // 5xx — збій на боці Telegram, варто спробувати ще раз; інші 4xx (неправильний chat_id, бота вигнали) — ні
  return { ok: false, error, retryInMs: response.status >= 500 ? TELEGRAM_RETRY_DELAY_MS : null };
}

/** Надсилає повідомлення з одним повтором. Кидає TelegramError, якщо не вдалося */
export async function sendTelegramMessage(text: string, options: TelegramOptions): Promise<void> {
  const sleep = options.sleep ?? defaultSleep;
  const first = await attempt(text, options);
  if (first.ok) return;
  if (first.retryInMs === null) throw first.error;

  await sleep(first.retryInMs);
  const second = await attempt(text, options);
  if (!second.ok) throw second.error;
}
