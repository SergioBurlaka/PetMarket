"use client";

// «Скинути 2FA» у картці користувача (поле ui колекції users): адмін скидає 2FA іншому
// працівникові, який загубив телефон, — під час наступного входу той налаштує код заново.
// Видно лише адміну і лише в чужій картці; права перевіряє сервер (src/lib/staffTotpReset.ts).
// Стилі — компоненти й змінні теми Payload: працює у світлій і темній темі адмінки.

import { Button, toast, useAuth, useDocumentInfo } from "@payloadcms/ui";
import { useState } from "react";

type Staff = { id: number | string; role?: string };

export default function ResetTotpButton() {
  const { user } = useAuth<Staff>();
  const { id } = useDocumentInfo();
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);

  // Новий користувач (ще без id), своя картка чи не адмін — кнопки нема
  if (!id || !user || user.role !== "admin" || String(user.id) === String(id)) return null;

  const reset = async () => {
    setBusy(true);
    try {
      const res = await fetch(`/api/users/${id}/reset-2fa`, { method: "POST", credentials: "same-origin" });
      const body = (await res.json().catch(() => null)) as { ok?: boolean; message?: string } | null;
      if (res.ok && body?.ok) toast.success(body.message ?? "2FA скинуто.");
      else toast.error(body?.message ?? "Не вдалося скинути 2FA. Спробуйте ще раз.");
    } catch {
      toast.error("Не вдалося скинути 2FA. Перевірте з'єднання й спробуйте ще раз.");
    } finally {
      setBusy(false);
      setConfirming(false);
    }
  };

  return (
    <div style={{ marginBlock: "var(--base)" }}>
      <p style={{ margin: "0 0 calc(var(--base) / 2)", color: "var(--theme-elevation-700)" }}>
        Двофакторний вхід. Якщо працівник загубив телефон — скиньте 2FA: під час наступного входу він
        налаштує код заново.
      </p>
      {confirming ? (
        <div role="group" aria-label="Підтвердження скидання 2FA" style={{ display: "flex", flexWrap: "wrap", gap: "calc(var(--base) / 2)" }}>
          <Button buttonStyle="primary" disabled={busy} margin={false} onClick={reset}>
            Так, скинути 2FA
          </Button>
          <Button buttonStyle="secondary" disabled={busy} margin={false} onClick={() => setConfirming(false)}>
            Скасувати
          </Button>
        </div>
      ) : (
        <Button buttonStyle="secondary" margin={false} onClick={() => setConfirming(true)}>
          Скинути 2FA
        </Button>
      )}
    </div>
  );
}
