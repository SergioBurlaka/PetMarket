"use client";

// «Скинути 2FA» у картці користувача (поле ui колекції users): адмін скидає 2FA іншому
// працівникові, який загубив телефон, — під час наступного входу той налаштує код заново.
// Видно лише адміну і лише в чужій картці; права перевіряє сервер (src/lib/staffTotpReset.ts).
// Стилі — компоненти й змінні теми Payload: працює у світлій і темній темі адмінки.
// Клавіатура — як у ClearListButton: фокус на безпечній дії «Скасувати», Esc скасовує,
// після виходу з підтвердження фокус повертається на «Скинути 2FA».

import { Button, toast, useAuth, useDocumentInfo } from "@payloadcms/ui";
import { useEffect, useRef, useState, type KeyboardEvent } from "react";

type Staff = { id: number | string; role?: string };

export default function ResetTotpButton() {
  const { user } = useAuth<Staff>();
  const { id } = useDocumentInfo();
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);
  // Фокус переносимо лише після дії людини, не при першому рендері
  const moveFocus = useRef(false);

  useEffect(() => {
    if (!moveFocus.current) return;
    moveFocus.current = false;
    // Button Payload не передає ref — шукаємо кнопку в обгортці
    const target = confirming ? '[data-action="cancel"] button' : "button";
    wrapRef.current?.querySelector<HTMLButtonElement>(target)?.focus();
  }, [confirming]);

  // Новий користувач (ще без id), своя картка чи не адмін — кнопки нема
  if (!id || !user || user.role !== "admin" || String(user.id) === String(id)) return null;

  const switchTo = (next: boolean) => {
    moveFocus.current = true;
    setConfirming(next);
  };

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
      switchTo(false);
    }
  };

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === "Escape" && !busy) {
      event.preventDefault();
      switchTo(false);
    }
  };

  return (
    <div ref={wrapRef} style={{ marginBlock: "var(--base)" }}>
      <p style={{ margin: "0 0 calc(var(--base) / 2)", color: "var(--theme-elevation-700)" }}>
        Двофакторний вхід. Якщо працівник загубив телефон — скиньте 2FA: під час наступного входу він
        налаштує код заново.
      </p>
      {confirming ? (
        <div
          role="group"
          aria-label="Підтвердити скидання 2FA"
          onKeyDown={onKeyDown}
          style={{ display: "flex", flexWrap: "wrap", gap: "calc(var(--base) / 2)" }}
        >
          <Button buttonStyle="primary" disabled={busy} margin={false} onClick={reset}>
            Так, скинути 2FA
          </Button>
          <span data-action="cancel">
            <Button buttonStyle="secondary" disabled={busy} margin={false} onClick={() => switchTo(false)}>
              Скасувати
            </Button>
          </span>
        </div>
      ) : (
        <Button buttonStyle="secondary" margin={false} onClick={() => switchTo(true)}>
          Скинути 2FA
        </Button>
      )}
    </div>
  );
}
