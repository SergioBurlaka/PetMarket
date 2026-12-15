"use client";

// «Вийти» на екранах 2FA: без неї людина, що передумала налаштовувати код, лишалась би на
// екрані — /admin/logout плагін перенаправляє назад на налаштування. Вихід — той самий запит,
// що й у смужці персоналу; потім — сторінка входу (і при помилці: сесію далі покаже сервер).

import { useState } from "react";

export default function TotpLogoutButton() {
  const [busy, setBusy] = useState(false);

  const logOut = async () => {
    setBusy(true);
    try {
      await fetch("/api/users/logout", { method: "POST", credentials: "same-origin" });
    } finally {
      // Повне перезавантаження, не router.push: стан адмінки (користувач у провайдерах) має скинутись
      // eslint-disable-next-line @next/next/no-location-assign-relative-destination
      window.location.assign("/admin/login");
    }
  };

  return (
    <div className="staff-totp-logout">
      <button type="button" onClick={logOut} disabled={busy}>
        Вийти
      </button>
    </div>
  );
}
