// Статичний вміст головної, який не редагується в адмінці.

import type { IconName } from "@/components/Icon";
import type { Tone } from "@/lib/homeView";

/** Скільки елементів показує головна */
export const HOME_LIMITS = { categories: 8, hits: 8, brands: 12 } as const;

/** Колонок у сітці «Хітів» на десктопі (як у каталозі): хіти показуються лише повними рядами */
export const HITS_PER_ROW = 4;

/** Пункти бокового меню після тварин з CMS */
export const sidebarExtras: { label: string; href: string; icon: IconName; tone: "coral" | "mist" }[] = [
  { label: "Акції", href: "/catalog?badge=promo", icon: "percent", tone: "coral" },
  { label: "Новинки", href: "/catalog?badge=new", icon: "star", tone: "mist" },
];

/** Підписи вкладок фільтра хітів (давальний відмінок); невідома тварина — її назва з CMS */
export const hitFilterLabels: Record<string, string> = {
  dog: "Собакам",
  cat: "Котам",
  rodent: "Гризунам",
  parrot: "Папугам",
  fish: "Рибкам",
};

export const benefits: { title: string; text: string; icon: IconName; tone: Tone }[] = [
  {
    title: "Самовивіз з магазину",
    text: "Оберіть один із трьох магазинів у Запоріжжі — зберемо замовлення і зателефонуємо, коли буде готово.",
    icon: "store",
    tone: "pink",
  },
  {
    title: "Нова Пошта по Україні",
    text: "Доставка у відділення або поштомат. Менеджер підтвердить замовлення телефоном.",
    icon: "truck",
    tone: "lavender",
  },
  {
    title: "Корм на вагу",
    text: "Беріть скільки потрібно, а не цілий мішок. Зручно, щоб спробувати новий корм.",
    icon: "scale",
    tone: "powder",
  },
];

export const footerColumns: { title: string; links: { label: string; href: string }[] }[] = [
  {
    title: "Каталог",
    links: [
      { label: "Корм", href: "/catalog/food" },
      { label: "Смаколики", href: "/catalog/treats" },
      { label: "Наповнювачі", href: "/catalog/litter" },
      { label: "Амуніція та одяг", href: "/catalog/gear" },
      { label: "Ветеринарні препарати", href: "/catalog/vet" },
    ],
  },
  {
    title: "Покупцям",
    links: [
      { label: "Доставка і оплата", href: "/delivery" },
      { label: "Самовивіз", href: "/#stores" },
      { label: "Повернення товару", href: "/returns" },
      { label: "Про нас", href: "/about" },
    ],
  },
];
