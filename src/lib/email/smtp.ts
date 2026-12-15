// Налаштування SMTP зі змінних середовища (пошта для відновлення пароля персоналу).
// SMTP_HOST порожній — пошта не налаштована: адаптер не підключаємо зовсім. Інакше nodemailer
// без налаштувань створив би тестовий акаунт Ethereal, і листи йшли б туди.

export type SmtpSettings = {
  host: string;
  port: number;
  secure: boolean;
  auth?: { user: string; pass: string };
  fromName: string;
  fromAddress: string;
};

type Env = Record<string, string | undefined>;

const DEFAULT_FROM_NAME = "My Pets Shop";

/** «My Pets Shop <no-reply@домен>» або просто «no-reply@домен»; не схоже на адресу — `null` */
export function parseMailFrom(raw: string | undefined): { name: string; address: string } | null {
  const value = raw?.trim();
  if (!value) return null;
  const match = /^(?:"?([^"<]*?)"?\s*)?<([^<>\s]+@[^<>\s]+)>$/.exec(value) ?? /^()([^<>\s]+@[^<>\s]+)$/.exec(value);
  if (!match) return null;
  return { name: match[1]?.trim() || DEFAULT_FROM_NAME, address: match[2] };
}

export function smtpSettingsFrom(env: Env): SmtpSettings | null {
  const host = env.SMTP_HOST?.trim();
  if (!host) return null;

  const from = parseMailFrom(env.MAIL_FROM);
  // Без зворотної адреси лист не відправити — помилка налаштувань, а не тихий пропуск
  if (!from) throw new Error("SMTP_HOST задано, але MAIL_FROM порожній або не схожий на адресу (приклад: My Pets Shop <no-reply@домен>).");

  const secure = ["1", "true"].includes(env.SMTP_SECURE?.trim().toLowerCase() ?? "");
  const port = Number.parseInt(env.SMTP_PORT ?? "", 10);
  const user = env.SMTP_USER?.trim();

  return {
    host,
    port: Number.isInteger(port) && port > 0 ? port : secure ? 465 : 587,
    secure,
    // Mailpit у dev приймає листи без логіна
    auth: user ? { user, pass: env.SMTP_PASS ?? "" } : undefined,
    fromName: from.name,
    fromAddress: from.address,
  };
}
