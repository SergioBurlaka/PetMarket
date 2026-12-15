// Лист «Відновлення пароля» для персоналу (auth.forgotPassword у src/collections/Users.ts).
// Посилання будується лише від SITE_URL, а не від заголовка Host запиту: інакше підроблений Host
// підставив би в лист чужий домен, і токен відновлення пішов би зловмиснику (host header injection).

import { SITE_URL } from "@/lib/siteUrl";

export const PASSWORD_RESET_SUBJECT = "Відновлення пароля — My Pets Shop";

// Дзеркало токенів з src/app/(frontend)/globals.css (@theme): поштові клієнти не знають CSS-змінних.
// Кнопка — coral-ink, а не coral: білий текст на coral має контраст нижче 4.5:1
const COLORS = {
  navy: "#1f3470",
  coralInk: "#b8381a",
  ink: "#1b1b1f",
  muted: "#4a4e5e",
  mistStrong: "#f4f1f8",
  white: "#ffffff",
} as const;

/** Адреса сторінки нового пароля в адмінці Payload */
export function passwordResetUrl(token: string, siteUrl: string = SITE_URL): string {
  return `${siteUrl.replace(/\/+$/, "")}/admin/reset/${encodeURIComponent(token)}`;
}

const escapeHtml = (value: string) =>
  value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");

type ResetEmail = { token: string; name?: string | null; siteUrl?: string };

/** Простий HTML на таблицях і inline-стилях — так його однаково показують поштові клієнти */
export function passwordResetEmailHtml({ token, name, siteUrl = SITE_URL }: ResetEmail): string {
  const url = escapeHtml(passwordResetUrl(token, siteUrl));
  const greeting = name?.trim() ? `Вітаємо, ${escapeHtml(name.trim())}!` : "Вітаємо!";

  return `<!DOCTYPE html>
<html lang="uk">
<head><meta charset="utf-8"><title>${PASSWORD_RESET_SUBJECT}</title></head>
<body style="margin:0;padding:0;background:${COLORS.mistStrong};font-family:Arial,Helvetica,sans-serif;color:${COLORS.ink};">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${COLORS.mistStrong};padding:32px 16px;">
<tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:520px;background:${COLORS.white};border-radius:16px;padding:32px;">
<tr><td style="font-size:22px;font-weight:800;letter-spacing:1px;color:${COLORS.navy};padding-bottom:24px;">MY PETS SHOP</td></tr>
<tr><td style="font-size:16px;line-height:1.5;padding-bottom:8px;">${greeting}</td></tr>
<tr><td style="font-size:16px;line-height:1.5;padding-bottom:24px;">Ми отримали запит на відновлення пароля до адмінки магазину. Щоб задати новий пароль, натисніть кнопку — посилання діє 1 годину.</td></tr>
<tr><td style="padding-bottom:24px;"><a href="${url}" style="display:inline-block;background:${COLORS.coralInk};color:${COLORS.white};font-size:16px;font-weight:700;text-decoration:none;padding:14px 28px;border-radius:999px;">Задати новий пароль</a></td></tr>
<tr><td style="font-size:14px;line-height:1.5;color:${COLORS.muted};padding-bottom:4px;">Якщо кнопка не відкривається, скопіюйте посилання в браузер:</td></tr>
<tr><td style="font-size:14px;line-height:1.5;word-break:break-all;padding-bottom:24px;"><a href="${url}" style="color:${COLORS.navy};">${url}</a></td></tr>
<tr><td style="font-size:14px;line-height:1.5;color:${COLORS.muted};">Якщо ви не запитували відновлення пароля — проігноруйте цей лист, пароль не зміниться.</td></tr>
</table>
</td></tr>
</table>
</body>
</html>`;
}
