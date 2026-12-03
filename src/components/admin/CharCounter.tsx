"use client";

// Лічильник символів під текстовим полем адмінки (admin.components.afterInput):
// «57 / 160» — щоб менеджер бачив ліміт опису для пошуковиків ще до збереження.
// Колір — змінні теми Payload: працює у світлій і темній темі адмінки.

import { useField } from "@payloadcms/ui";

type Props = { path: string; max: number };

export default function CharCounter({ path, max }: Props) {
  const { value } = useField<string>({ path });
  const length = typeof value === "string" ? value.length : 0;
  const over = length > max;
  return (
    <div
      aria-live="polite"
      style={{
        marginTop: "calc(var(--base) / 4)",
        fontSize: "13px",
        color: over ? "var(--theme-error-500)" : "var(--theme-elevation-500)",
      }}
    >
      {length} / {max}
      {over && " — задовго"}
    </div>
  );
}
