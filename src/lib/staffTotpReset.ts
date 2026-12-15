// Скидання 2FA персоналу адміністратором (людина загубила телефон): обнуляється секрет і лічильник
// невірних кодів — під час наступного входу знову екран налаштування (QR). Інші поля не змінюються.
// Адмін сам собі — CLI scripts/staff-reset-2fa.mjs (docs/deploy.md).

import type { Access, Endpoint, PayloadRequest } from "payload";
import { totpAccess } from "payload-totp";

import { isAdmin } from "@/access";

/** Колекція плагіна payload-totp з лічильником невірних кодів (id документа = id користувача) */
const TOTP_ATTEMPTS = "totp-attempts";

// Власні ендпоінти плагін не обгортає — перевіряємо самі: адмін, який у цій сесії ввів код
const adminAfterTotp: Access = totpAccess(isAdmin);

export const RESET_TOTP_MESSAGES = {
  forbidden: "Скидати 2FA може лише адміністратор після входу з кодом.",
  self: "Свою 2FA тут не скинути — для цього є команда на сервері (docs/deploy.md).",
  notFound: "Користувача не знайдено.",
  done: (email: string) => `2FA скинуто: ${email}. Під час наступного входу — налаштування заново.`,
};

type ResetResult = { status: number; ok: boolean; message: string };

export async function resetStaffTotp(req: PayloadRequest, targetId: string | undefined): Promise<ResetResult> {
  if ((await adminAfterTotp({ req })) !== true) {
    return { status: 403, ok: false, message: RESET_TOTP_MESSAGES.forbidden };
  }
  if (!targetId) return { status: 404, ok: false, message: RESET_TOTP_MESSAGES.notFound };
  if (String(targetId) === String(req.user?.id)) {
    return { status: 400, ok: false, message: RESET_TOTP_MESSAGES.self };
  }

  const user = await req.payload.findByID({
    collection: "users",
    id: targetId,
    depth: 0,
    overrideAccess: true,
    disableErrors: true,
  });
  if (!user) return { status: 404, ok: false, message: RESET_TOTP_MESSAGES.notFound };

  // totpSecret закритий для API (access false) — пишемо з overrideAccess, як сам плагін
  await req.payload.update({ collection: "users", id: user.id, data: { totpSecret: null }, overrideAccess: true });
  // Лічильник кодів — через адаптер БД, як у плагіні (колекція без доступу через API)
  await req.payload.db.deleteMany({ collection: TOTP_ATTEMPTS, where: { id: { equals: String(user.id) } } });

  return { status: 200, ok: true, message: RESET_TOTP_MESSAGES.done(user.email) };
}

/** POST /api/users/:id/reset-2fa — кнопка «Скинути 2FA» в картці користувача */
export const resetTotpEndpoint: Endpoint = {
  path: "/:id/reset-2fa",
  method: "post",
  handler: async (req) => {
    const id = req.routeParams?.id;
    const { status, ok, message } = await resetStaffTotp(req, typeof id === "string" || typeof id === "number" ? String(id) : undefined);
    return Response.json({ ok, message }, { status });
  },
};
