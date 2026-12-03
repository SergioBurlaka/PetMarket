// Єдиний модуль кешування даних сайту. Запити (src/lib/queries/) і хуки Payload
// не викликають unstable_cache / revalidateTag напряму — лише cached() та invalidate().
//
// Технічний борг: unstable_cache — API кешу Next без cacheComponents. Коли Payload офіційно
// підтримає cacheComponents, перехід на "use cache" + cacheTag змінює лише цей файл.

import { revalidateTag, unstable_cache } from "next/cache";

/** Теги кешу: один на колекцію / глобал Payload, від якого залежать сторінки */
export const TAGS = {
  products: "products",
  categories: "categories",
  animals: "animals",
  brands: "brands",
  stores: "stores",
  siteSettings: "site-settings",
  pages: "pages",
  /** Довідники Нової Пошти (міста, відділення) — не з Payload, живуть за власними строками */
  novaPoshta: "nova-poshta",
} as const;

export type CacheTag = (typeof TAGS)[keyof typeof TAGS];

/**
 * Страхувальний строк життя кешу, с. Основне оновлення — теги з хуків Payload, але хук
 * спрацьовує ще всередині транзакції: запит, що встиг між скиданням і комітом, може покласти
 * в кеш старі дані. Тоді вони проживуть не довше години, а не до наступної правки.
 */
const SAFETY_REVALIDATE_SECONDS = 3600;

/**
 * Кешує результат асинхронної функції до інвалідації будь-якого з тегів
 * (або до SAFETY_REVALIDATE_SECONDS; дані не з Payload задають свій строк — revalidateSeconds).
 * Кинута помилка не кешується: так модулі відмовляються кешувати порожні чи неповні відповіді.
 * key — явний унікальний ключ запиту (напр. "home:hits"): на ім'я функції не покладаємось,
 * бо у продакшн-збірці імена можуть мінімізуватись.
 * Результат серіалізується в JSON: повертати прості об'єкти (view-моделі), не класи.
 */
export function cached<Args extends unknown[], Result>(
  fn: (...args: Args) => Promise<Result>,
  tags: CacheTag[],
  key: string,
  options: { revalidateSeconds?: number } = {},
): (...args: Args) => Promise<Result> {
  return unstable_cache(fn, [key], { tags, revalidate: options.revalidateSeconds ?? SAFETY_REVALIDATE_SECONDS });
}

/**
 * Скидає кеш за тегами одразу ({ expire: 0 }): наступний запит бачить нові дані,
 * а не застарілу копію (як було б з профілем "max").
 * Поза запитом Next (seed через `payload run`, скрипти) revalidateTag кидає
 * «static generation store missing» — там кешу Next нема й скидати нічого, тож лише попереджаємо.
 */
export function invalidate(tags: CacheTag[]): void {
  for (const tag of tags) {
    try {
      revalidateTag(tag, { expire: 0 });
    } catch (error) {
      console.warn(`[cache] Не вдалося скинути кеш «${tag}»: ${(error as Error).message}`);
    }
  }
}
