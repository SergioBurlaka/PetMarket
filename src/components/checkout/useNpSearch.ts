"use client";

// Запит до проксі /np/* з затримкою (debounce) і скасуванням застарілих: результат прив'язаний до URL,
// тож відповідь на старий запит не перекриє новий. Поки нова відповідь іде — показуються попередні дані.
// НП відповідає нестабільно (таймаут, «To many requests»), тож «недоступна» — лише після повтору:
// разовий збій не перемикає форму на ручні поля.

import { useEffect, useRef, useState } from "react";

import { fetchNp, type NpResult } from "@/lib/novaPoshta/browser";

export type NpSearch<T> =
  | { status: "idle" }
  /** last — попередня успішна відповідь (щоб список не блимав між запитами) */
  | { status: "loading"; last: T | null }
  | NpResult<T>;

/** Пауза перед повтором запиту, який НП не обслужила */
const RETRY_DELAY_MS = 1500;

type Options = {
  /** Затримка перед запитом, мс (debounce введення) */
  delayMs?: number;
  /** НП недоступна (503 чи мережа двічі поспіль) — викликається з відповіді, не під час рендера */
  onUnavailable?: () => void;
  /**
   * Попередні дані показуються під час завантаження лише в межах тієї самої області
   * (напр. «місто + вид пункту»): пункти старого міста не мають з'являтися під новим
   */
  scope?: string;
};

/** url = null — нічого не шукаємо */
export function useNpSearch<T>(url: string | null, { delayMs = 300, onUnavailable, scope = "" }: Options = {}): NpSearch<T> {
  const [state, setState] = useState<{ url: string; result: NpResult<T> } | null>(null);
  const [lastOk, setLastOk] = useState<{ scope: string; data: T } | null>(null);
  const onUnavailableRef = useRef(onUnavailable);
  useEffect(() => {
    onUnavailableRef.current = onUnavailable;
  });

  useEffect(() => {
    if (!url) return;
    const controller = new AbortController();
    let retryTimer: ReturnType<typeof setTimeout> | undefined;
    const attempt = (retriesLeft: number) =>
      fetchNp<T>(url, controller.signal)
        .then((result) => {
          if (result.status === "unavailable" && retriesLeft > 0) {
            retryTimer = setTimeout(() => void attempt(retriesLeft - 1), RETRY_DELAY_MS);
            return;
          }
          setState({ url, result });
          if (result.status === "ok") setLastOk({ scope, data: result.data });
          if (result.status === "unavailable") onUnavailableRef.current?.();
        })
        .catch(() => {
          // Скасовано новішим запитом — нічого не робимо
        });
    const timer = setTimeout(() => void attempt(1), delayMs);
    return () => {
      clearTimeout(timer);
      clearTimeout(retryTimer);
      controller.abort();
    };
  }, [url, delayMs, scope]);

  if (!url) return { status: "idle" };
  return state?.url === url ? state.result : { status: "loading", last: lastOk?.scope === scope ? lastOk.data : null };
}
