import { describe, expect, it } from "vitest";

import { sendTelegramMessage, TELEGRAM_MAX_RETRY_AFTER_MS, TELEGRAM_RETRY_DELAY_MS } from "./telegram";

const TOKEN = "123456:SECRET-token";

const json = (status: number, body: unknown) => new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });

/** Підмінний fetch: відповіді по черзі (Response або помилка), записує виклики */
function fakeFetch(...replies: (Response | Error)[]) {
  const calls: { url: string; body: Record<string, unknown> }[] = [];
  const fetch = (async (url: string, init: RequestInit) => {
    calls.push({ url, body: JSON.parse(String(init.body)) });
    const reply = replies.shift();
    if (!reply) throw new Error("no more replies");
    if (reply instanceof Error) throw reply;
    return reply;
  }) as unknown as typeof globalThis.fetch;
  return { fetch, calls };
}

function setup(...replies: (Response | Error)[]) {
  const fake = fakeFetch(...replies);
  const waits: number[] = [];
  const options = {
    token: TOKEN,
    chatId: "-100123",
    fetch: fake.fetch,
    sleep: async (ms: number) => {
      waits.push(ms);
    },
  };
  return { ...fake, waits, options };
}

const errorOf = async (promise: Promise<unknown>): Promise<Error> => {
  try {
    await promise;
  } catch (error) {
    return error as Error;
  }
  throw new Error("очікували помилку");
};

describe("sendTelegramMessage", () => {
  it("успіх: один запит sendMessage з HTML і без прев'ю посилань", async () => {
    const env = setup(json(200, { ok: true, result: {} }));
    await sendTelegramMessage("<b>Привіт</b>", env.options);
    expect(env.calls).toHaveLength(1);
    expect(env.calls[0].url).toBe(`https://api.telegram.org/bot${TOKEN}/sendMessage`);
    expect(env.calls[0].body).toEqual({
      chat_id: "-100123",
      text: "<b>Привіт</b>",
      parse_mode: "HTML",
      link_preview_options: { is_disabled: true },
    });
  });

  it("500 → повтор через 2 с → успіх", async () => {
    const env = setup(json(500, { ok: false, description: "Internal Server Error" }), json(200, { ok: true }));
    await sendTelegramMessage("x", env.options);
    expect(env.calls).toHaveLength(2);
    expect(env.waits).toEqual([TELEGRAM_RETRY_DELAY_MS]);
  });

  it("мережева помилка → повтор", async () => {
    const env = setup(new TypeError("fetch failed"), json(200, { ok: true }));
    await sendTelegramMessage("x", env.options);
    expect(env.calls).toHaveLength(2);
  });

  it("429 — чекає retry_after, але не довше 10 с", async () => {
    const short = setup(json(429, { ok: false, description: "Too Many Requests: retry after 5", parameters: { retry_after: 5 } }), json(200, { ok: true }));
    await sendTelegramMessage("x", short.options);
    expect(short.waits).toEqual([5000]);

    const long = setup(json(429, { ok: false, description: "Too Many Requests", parameters: { retry_after: 60 } }), json(200, { ok: true }));
    await sendTelegramMessage("x", long.options);
    expect(long.waits).toEqual([TELEGRAM_MAX_RETRY_AFTER_MS]);
  });

  it("429 без retry_after — звичайна пауза 2 с; 200 з ok: false — помилка", async () => {
    const env = setup(json(429, { ok: false, description: "Too Many Requests" }), json(200, { ok: true }));
    await sendTelegramMessage("x", env.options);
    expect(env.waits).toEqual([TELEGRAM_RETRY_DELAY_MS]);

    const notOk = setup(json(200, { ok: false, description: "Bad Request: message is too long" }));
    expect((await errorOf(sendTelegramMessage("x", notOk.options))).message).toBe("Telegram 200: Bad Request: message is too long");
  });

  it("400 — без повтору, помилка з кодом і description", async () => {
    const env = setup(json(400, { ok: false, description: "Bad Request: chat not found" }));
    const error = await errorOf(sendTelegramMessage("x", env.options));
    expect(error.message).toBe("Telegram 400: Bad Request: chat not found");
    expect(env.calls).toHaveLength(1);
  });

  it("друга спроба теж невдала — помилка другої спроби", async () => {
    const env = setup(json(502, { ok: false, description: "Bad Gateway" }), json(503, { ok: false, description: "Unavailable" }));
    expect((await errorOf(sendTelegramMessage("x", env.options))).message).toBe("Telegram 503: Unavailable");
    expect(env.calls).toHaveLength(2);
  });

  it("тайм-аут — помилка «тайм-аут» без повтору (запит міг дійти)", async () => {
    const timeout = new DOMException("The operation was aborted due to timeout", "TimeoutError");
    const env = setup(timeout as unknown as Error);
    expect((await errorOf(sendTelegramMessage("x", env.options))).message).toBe("тайм-аут");
    expect(env.calls).toHaveLength(1);
  });

  it("у тексті помилки немає токена", async () => {
    const cases = [
      setup(json(401, { ok: false, description: "Unauthorized" })),
      setup(new TypeError(`request to https://api.telegram.org/bot${TOKEN}/sendMessage failed`), new TypeError(`bot${TOKEN}`)),
    ];
    for (const env of cases) {
      const error = await errorOf(sendTelegramMessage("x", env.options));
      expect(error.message).not.toContain(TOKEN);
      expect(String(error.stack)).not.toContain(TOKEN);
    }
  });
});
