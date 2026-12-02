// Стан у localStorage для useSyncExternalStore: кошик, обране.
// Без React — тестується окремо; хуки — у src/lib/cart/store.ts і src/lib/favorites/store.ts.

/** Те, що потрібно від localStorage (у тестах — проста заглушка) */
export type KeyValueStorage = Pick<Storage, "getItem" | "setItem">;

export type LocalStore<T> = {
  subscribe: (listener: () => void) => () => void;
  /** Поточне значення; той самий об'єкт, поки рядок у сховищі не змінився (вимога useSyncExternalStore) */
  getSnapshot: () => T;
  /** На сервері й під час гідратації — порожнє значення: розмітка збігається з серверною */
  getServerSnapshot: () => T;
  update: (fn: (value: T) => T) => void;
};

type Options<T> = {
  key: string;
  empty: T;
  parse: (raw: string | null) => T;
  serialize: (value: T) => string;
  /** Звідки читати; null — сховище недоступне (SSR, приватний режим) */
  storage?: () => KeyValueStorage | null;
  /** Події інших вкладок; за замовчуванням — window */
  events?: Pick<Window, "addEventListener" | "removeEventListener"> | null;
};

const browserStorage = (): KeyValueStorage | null => {
  try {
    return typeof window === "undefined" ? null : window.localStorage;
  } catch {
    // Заблоковані cookies / приватний режим: доступ до localStorage кидає SecurityError
    return null;
  }
};

export function createLocalStore<T>({
  key,
  empty,
  parse,
  serialize,
  storage = browserStorage,
  events = typeof window === "undefined" ? null : window,
}: Options<T>): LocalStore<T> {
  const listeners = new Set<() => void>();
  // Без сховища стан живе лише в пам'яті цієї вкладки
  let memory: string | null = null;
  let cache: { raw: string | null; value: T } | null = null;

  const read = (): string | null => {
    const s = storage();
    if (!s) return memory;
    try {
      return s.getItem(key);
    } catch {
      return memory;
    }
  };

  const notify = () => listeners.forEach((l) => l());

  const onStorage = (event: Event) => {
    // Інша вкладка змінила це значення (або очистила все сховище — key === null)
    const changed = (event as StorageEvent).key;
    if (changed === key || changed === null) notify();
  };

  const getSnapshot = (): T => {
    const raw = read();
    if (!cache || cache.raw !== raw) cache = { raw, value: parse(raw) };
    return cache.value;
  };

  return {
    getSnapshot,
    subscribe(listener) {
      if (listeners.size === 0) events?.addEventListener("storage", onStorage);
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
        if (listeners.size === 0) events?.removeEventListener("storage", onStorage);
      };
    },
    getServerSnapshot: () => empty,
    update(fn) {
      const raw = serialize(fn(getSnapshot()));
      memory = raw;
      try {
        storage()?.setItem(key, raw);
      } catch {
        // Сховище переповнене чи заблоковане — стан лишається в пам'яті до перезавантаження
      }
      notify();
    },
  };
}
