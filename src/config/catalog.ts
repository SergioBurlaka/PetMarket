// Статичні тексти каталогу, які не редагуються в адмінці.

import type { CatalogBadge, CatalogSort } from "@/lib/catalog/params";

/** H1 сторінки тварини (родовий відмінок); невідома тварина — «Товари: <назва з CMS>» */
export const animalPageTitles: Record<string, string> = {
  dog: "Товари для собак",
  cat: "Товари для котів",
  parrot: "Товари для папуг",
  rodent: "Товари для гризунів",
  fish: "Товари для рибок",
};

export const sortLabels: Record<CatalogSort, string> = {
  popular: "Спочатку популярні",
  price_asc: "Спочатку дешевші",
  price_desc: "Спочатку дорожчі",
  new: "Новинки",
};

export const unitLabels = { piece: "Поштучно", kg: "На вагу" } as const;

/** Підписи активного фільтра за бейджем (посилання «Акції» / «Новинки» з головної) */
export const badgeLabels: Record<CatalogBadge, string> = {
  promo: "Акції",
  new: "Новинки",
  hit: "Хіти",
};

/** Скільки брендів видно до «Показати всі» */
export const BRANDS_VISIBLE = 5;
