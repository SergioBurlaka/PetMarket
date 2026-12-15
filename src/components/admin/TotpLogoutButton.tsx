"use client";

// «Вийти» на екранах 2FA: без неї людина, що передумала налаштовувати код, лишалась би на
// екрані — /admin/logout плагін перенаправляє назад на налаштування. Вихід — той самий запит,
// що й у смужці персоналу; потім — сторінка входу (і при помилці: сесію далі покаже сервер).

import { useEffect, useState } from "react";

/** Клітинки коду плагіна (`input[name=token]` — прихований сусід їхньої обгортки) */
const OTP_CELL = "input[name='token'] + div input";

export default function TotpLogoutButton() {
  const [busy, setBusy] = useState(false);

  // Плагін у клітинках коду скасовує будь-яку нецифрову клавішу, зокрема Tab, — з клавіатури
  // з них не вийти (WCAG 2.1.2). Tab із клітинки не пускаємо до React (обробники на root),
  // тож браузер переводить фокус як завжди; цифри, стрілки, Backspace — без змін.
  useEffect(() => {
    const letTabThrough = (event: KeyboardEvent) => {
      if (event.key === "Tab" && event.target instanceof Element && event.target.matches(OTP_CELL)) {
        event.stopPropagation();
      }
    };
    window.addEventListener("keydown", letTabThrough, { capture: true });
    return () => window.removeEventListener("keydown", letTabThrough, { capture: true });
  }, []);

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
