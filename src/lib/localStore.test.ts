import { describe, expect, it, vi } from "vitest";

import { createLocalStore, type KeyValueStorage } from "./localStore";

const memoryStorage = (initial: Record<string, string> = {}): KeyValueStorage & { data: Record<string, string> } => {
  const data = { ...initial };
  return { data, getItem: (k) => data[k] ?? null, setItem: (k, v) => void (data[k] = v) };
};

const parseList = (raw: string | null): string[] => {
  try {
    const v: unknown = JSON.parse(raw ?? "[]");
    return Array.isArray(v) ? v.filter((x) => typeof x === "string") : [];
  } catch {
    return [];
  }
};

const setup = (storage: KeyValueStorage | null, events = new EventTarget()) =>
  createLocalStore<string[]>({
    key: "test-v1",
    empty: [],
    parse: parseList,
    serialize: JSON.stringify,
    storage: () => storage,
    events: events as unknown as Window,
  });

describe("createLocalStore", () => {
  it("читає, пише й сповіщає підписників", () => {
    const storage = memoryStorage({ "test-v1": '["a"]' });
    const store = setup(storage);
    const listener = vi.fn();
    store.subscribe(listener);

    expect(store.getSnapshot()).toEqual(["a"]);
    store.update((list) => [...list, "b"]);
    expect(storage.data["test-v1"]).toBe('["a","b"]');
    expect(store.getSnapshot()).toEqual(["a", "b"]);
    expect(listener).toHaveBeenCalledTimes(1);
  });

  it("знімок стабільний, поки рядок у сховищі не змінився", () => {
    const store = setup(memoryStorage({ "test-v1": '["a"]' }));
    expect(store.getSnapshot()).toBe(store.getSnapshot());
  });

  it("пошкоджене значення — порожнє, без помилки", () => {
    expect(setup(memoryStorage({ "test-v1": "{oops" })).getSnapshot()).toEqual([]);
  });

  it("серверний знімок — завжди порожній", () => {
    expect(setup(memoryStorage({ "test-v1": '["a"]' })).getServerSnapshot()).toEqual([]);
  });

  it("подія storage з іншої вкладки — сповіщення лише для свого ключа; відписка знімає слухача", () => {
    const events = new EventTarget();
    const store = setup(memoryStorage(), events);
    const listener = vi.fn();
    const unsubscribe = store.subscribe(listener);

    const storageEvent = (key: string | null) => Object.assign(new Event("storage"), { key });
    events.dispatchEvent(storageEvent("other"));
    events.dispatchEvent(storageEvent("test-v1"));
    events.dispatchEvent(storageEvent(null));
    expect(listener).toHaveBeenCalledTimes(2);

    unsubscribe();
    events.dispatchEvent(storageEvent("test-v1"));
    expect(listener).toHaveBeenCalledTimes(2);
  });

  it("сховище недоступне або кидає — стан живе в пам'яті", () => {
    const failing: KeyValueStorage = {
      getItem: () => {
        throw new Error("SecurityError");
      },
      setItem: () => {
        throw new Error("QuotaExceeded");
      },
    };
    for (const storage of [null, failing]) {
      const store = setup(storage);
      store.update(() => ["x"]);
      expect(store.getSnapshot()).toEqual(["x"]);
    }
  });
});
