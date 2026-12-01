import type { IconName } from "@/components/Icon";

// Тимчасові дані для головної (до підключення Payload CMS).
// Значення в [дужках] — заглушки, їх замінять реальні дані з адмінки.

export type Tone = "pink" | "lavender" | "powder" | "mist" | "coral";
export type Animal = "dog" | "cat" | "parrot" | "rodent" | "fish";

export type NavItem = { label: string; href: string; icon: IconName; tone: Tone };

// Бокове меню: за тваринами (як у MasterZoo), категорії товарів — у «Каталозі»
export const animalNav: NavItem[] = [
  { label: "Собаки", href: "#", icon: "dog", tone: "pink" },
  { label: "Коти", href: "#", icon: "cat", tone: "lavender" },
  { label: "Папуги", href: "#", icon: "bird", tone: "powder" },
  { label: "Гризуни", href: "#", icon: "mouse", tone: "pink" },
  { label: "Рибки", href: "#", icon: "fish", tone: "powder" },
  { label: "Акції", href: "#", icon: "percent", tone: "coral" },
  { label: "Новинки", href: "#", icon: "star", tone: "mist" },
];

export const quickCategories: NavItem[] = [
  { label: "Корм", href: "#", icon: "bowl", tone: "pink" },
  { label: "Смаколики", href: "#", icon: "bone", tone: "lavender" },
  { label: "Наповнювачі", href: "#", icon: "sand", tone: "powder" },
  { label: "Іграшки", href: "#", icon: "ball", tone: "pink" },
  { label: "Амуніція", href: "#", icon: "leash", tone: "lavender" },
  { label: "Ветпрепарати", href: "#", icon: "pill", tone: "powder" },
  { label: "Догляд", href: "#", icon: "brush", tone: "pink" },
  { label: "Лежанки й будиночки", href: "#", icon: "bed", tone: "lavender" },
];

export type Promo = { label: string; badge: string; accent: "navy" | "coral" };

export const promos: Promo[] = [
  { label: "Корми [бренд]", badge: "3+1", accent: "navy" },
  { label: "Корм на вагу", badge: "200 г + 200 г", accent: "navy" },
  { label: "Ветпрепарати при корму від 2 кг", badge: "−[X]%", accent: "coral" },
];

export type Badge = "hit" | "promo" | "new" | "weight";

export type Product = {
  id: string;
  name: string;
  brand: string;
  /** Ціна в копійках; null — поки заглушка */
  priceKopiyky: number | null;
  /** piece — поштучно, kg — на вагу (ціна за кг) */
  unit: "piece" | "kg";
  animals: Animal[];
  badge: Badge;
  badgeText?: string;
  /** Залишок спільний для всіх магазинів (один склад) */
  stockLabel: "В наявності" | "Під замовлення";
  tone: "pink" | "lavender" | "powder";
};

export const products: Product[] = [
  { id: "1", name: "Сухий корм для котів, на вагу", brand: "[Бренд]", priceKopiyky: null, unit: "kg", animals: ["cat"], badge: "weight", stockLabel: "В наявності", tone: "pink" },
  { id: "2", name: "Вологий корм для котів, пауч 85 г", brand: "[Бренд]", priceKopiyky: null, unit: "piece", animals: ["cat"], badge: "promo", badgeText: "3+1", stockLabel: "В наявності", tone: "lavender" },
  { id: "3", name: "Дощовик для собак, розмір M", brand: "[Бренд]", priceKopiyky: null, unit: "piece", animals: ["dog"], badge: "new", stockLabel: "В наявності", tone: "powder" },
  { id: "4", name: "Силікагелевий наповнювач, 3,8 л", brand: "[Бренд]", priceKopiyky: null, unit: "piece", animals: ["cat"], badge: "hit", stockLabel: "В наявності", tone: "pink" },
  { id: "5", name: "Зерновий корм для папуг, 500 г", brand: "[Бренд]", priceKopiyky: null, unit: "piece", animals: ["parrot"], badge: "hit", stockLabel: "Під замовлення", tone: "lavender" },
  { id: "6", name: "Сіно для гризунів, 500 г", brand: "[Бренд]", priceKopiyky: null, unit: "piece", animals: ["rodent"], badge: "hit", stockLabel: "В наявності", tone: "powder" },
];

export const benefits: { title: string; text: string; icon: IconName; tone: "pink" | "lavender" | "powder" }[] = [
  { title: "Самовивіз з магазину", text: "Оберіть один із трьох магазинів у Запоріжжі — зберемо замовлення і зателефонуємо, коли буде готово.", icon: "store", tone: "pink" },
  { title: "Нова Пошта по Україні", text: "Доставка у відділення або поштомат. Менеджер підтвердить замовлення телефоном.", icon: "truck", tone: "lavender" },
  { title: "Корм на вагу", text: "Беріть скільки потрібно — від [мін. вага] г. Зручно, щоб спробувати новий корм.", icon: "scale", tone: "powder" },
];

export type Store = { id: string; address: string; note: string; hours: string };

// Джерело: Instagram @my_pets_shop_zp. Графік уточнити для кожного магазину.
export const stores: Store[] = [
  { id: "central", address: "бульвар Центральний, 27", note: "Головний магазин", hours: "Пн–Пт 10:00–19:00 · Сб–Нд 10:00–17:30" },
  { id: "charivna", address: "вул. Чарівна, 145г", note: "ТЦ «Айсберг», 2 поверх", hours: "Пн–Пт 10:00–19:00 · Сб–Нд 10:00–17:30" },
  { id: "shchaslyva", address: "вул. Щаслива, 9", note: "Новий магазин", hours: "Пн–Пт 10:00–19:00 · Сб–Нд 10:00–17:30" },
];

export const brands = ["Royal Canin", "Optimeal", "Клуб 4 Лапи", "Мяу!", "[Бренд]", "[Бренд]"];

export const instagramUrl = "https://www.instagram.com/my_pets_shop_zp/";

export const footerColumns = [
  { title: "Каталог", links: ["Корм", "Смаколики", "Наповнювачі", "Амуніція та одяг", "Ветеринарні препарати"] },
  { title: "Покупцям", links: ["Доставка і оплата", "Самовивіз", "Повернення товару", "Про нас"] },
];
