// Тексти сторінки «Обране» (макет Favorites), які не редагуються в адмінці.

import { pluralUk } from "@/lib/catalog/text";

export const favoritesTexts = {
  title: "Обране",
  storageNote: "Обране зберігається в цьому браузері — на іншому пристрої список буде свій.",
  loading: "Завантажуємо обране…",
  loadError: "Не вдалося завантажити обране.",
  retry: "Спробувати ще раз",
  emptyTitle: "Тут поки порожньо",
  emptyText:
    "Натискайте на сердечко в картці товару, щоб зберегти улюблені корми й смаколики й швидко знайти їх наступного разу.",
  emptyCta: "Перейти в каталог",
  removedToast: "Прибрано з обраного",
  undo: "Повернути",
  undone: "Повернуто в обране",
  clear: {
    trigger: "Очистити список",
    question: "Очистити все?",
    confirm: "Так, очистити",
    cancel: "Скасувати",
    groupLabel: "Підтвердження очищення обраного",
    cleared: "Обране очищено",
  },
} as const;

/** Плашка про зниклі товари: «1 товар більше не продається, ми прибрали його зі списку.» */
export function removedNotice(count: number): string {
  const one = pluralUk(count, ["one", "few", "many"]) === "one";
  const noun = pluralUk(count, ["товар", "товари", "товарів"]);
  return one
    ? `${count} ${noun} більше не продається, ми прибрали його зі списку.`
    : `${count} ${noun} більше не продаються, ми прибрали їх зі списку.`;
}
