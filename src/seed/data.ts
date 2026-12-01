// Тестові дані магазину для npm run seed. Ціни — правдоподібні, у копійках;
// назви товарів загальні (бренд — так, вигадані моделі реальних брендів — ні).

export const animals = [
  { name: "Собаки", slug: "dog", icon: "dog", order: 1 },
  { name: "Коти", slug: "cat", icon: "cat", order: 2 },
  { name: "Папуги", slug: "parrot", icon: "bird", order: 3 },
  { name: "Гризуни", slug: "rodent", icon: "mouse", order: 4 },
  { name: "Рибки", slug: "fish", icon: "fish", order: 5 },
];

type CategorySeed = {
  name: string;
  slug: string;
  icon?: string;
  shortName?: string;
  /** Плитка на головній; порядок плиток = порядок у цьому масиві */
  showOnHome?: boolean;
  children?: { name: string; slug: string }[];
};

// Перші 8 — плитки швидких категорій на головній, у порядку макета
export const categories: CategorySeed[] = [
  { name: "Корм", slug: "food", icon: "bowl", showOnHome: true },
  { name: "Смаколики", slug: "treats", icon: "bone", showOnHome: true },
  {
    name: "Наповнювачі",
    slug: "litter",
    icon: "sand",
    showOnHome: true,
    children: [
      { name: "Силікагелеві", slug: "silica" },
      { name: "Бентонітові", slug: "bentonite" },
      { name: "Деревні", slug: "wood" },
      { name: "Соєві", slug: "soy" },
    ],
  },
  { name: "Іграшки", slug: "toys", icon: "ball", showOnHome: true },
  {
    name: "Амуніція",
    slug: "gear",
    icon: "leash",
    showOnHome: true,
    children: [
      { name: "Нашийники", slug: "collars" },
      { name: "Шлейки", slug: "harnesses" },
    ],
  },
  { name: "Ветеринарні препарати", slug: "vet", icon: "pill", shortName: "Ветпрепарати", showOnHome: true },
  {
    name: "Догляд",
    slug: "grooming",
    icon: "brush",
    showOnHome: true,
    children: [
      { name: "Розчіски", slug: "brushes" },
      { name: "Кігтерізи", slug: "nail-clippers" },
      { name: "Шампуні", slug: "shampoos" },
      { name: "Зубна паста", slug: "toothpaste" },
      { name: "Зубні щітки", slug: "toothbrushes" },
    ],
  },
  {
    name: "Товари для відпочинку",
    slug: "rest",
    icon: "bed",
    shortName: "Лежанки й будиночки",
    showOnHome: true,
    children: [
      { name: "Лежанки", slug: "beds" },
      { name: "Переноски", slug: "carriers" },
      { name: "Дряпки", slug: "scratchers" },
      { name: "М'які будиночки", slug: "houses" },
    ],
  },
  { name: "Одяг", slug: "clothes", icon: "tag" },
  { name: "Миски", slug: "bowls", icon: "bowl" },
  { name: "Клітки", slug: "cages", icon: "box" },
  { name: "Аксесуари для кліток", slug: "cage-accessories", icon: "box" },
  {
    name: "Різне",
    slug: "misc",
    icon: "leaf",
    children: [
      { name: "Сіно", slug: "hay" },
      { name: "Трава", slug: "grass" },
      { name: "Дистильована вода", slug: "distilled-water" },
    ],
  },
];

export const siteSettings = {
  topBarText: "Самовивіз з 3 магазинів у Запоріжжі · Доставка Новою Поштою по всій Україні",
  instagramUrl: "https://www.instagram.com/my_pets_shop_zp/",
  weeklyPromos: [
    { label: "Корми Optimeal", badge: "3+1", accent: "navy" as const },
    { label: "Корм на вагу", badge: "200 г + 200 г", accent: "navy" as const },
    { label: "Ветпрепарати при корму від 2 кг", badge: "−10%", accent: "coral" as const },
  ],
};

export const brands = [
  { name: "Royal Canin", slug: "royal-canin" },
  { name: "Optimeal", slug: "optimeal" },
  { name: "Клуб 4 Лапи", slug: "klub-4-lapy" },
  { name: "Мяу!", slug: "miau" },
];

const HOURS = "Пн–Пт 10:00–19:00 · Сб–Нд 10:00–17:30";

export const stores = [
  { name: "Головний магазин", address: "бульвар Центральний, 27", note: "Головний магазин", hours: HOURS, order: 1 },
  { name: "ТЦ «Айсберг»", address: "вул. Чарівна, 145г", note: "ТЦ «Айсберг», 2 поверх", hours: HOURS, order: 2 },
  { name: "Щаслива", address: "вул. Щаслива, 9", note: "Новий магазин", hours: HOURS, order: 3 },
];

type Badge = "hit" | "new" | "promo";

export type ProductSeed = {
  title: string;
  sku: string;
  category: string;
  animals: string[];
  brand?: string;
  unit?: "piece" | "kg";
  priceKopiyky: number;
  oldPriceKopiyky?: number;
  stockQuantity: number;
  minGrams?: number;
  stepGrams?: number;
  badges?: Badge[];
  promoLabel?: string;
  composition?: string;
  status?: "draft" | "published";
  variants?: { label: string; sku: string; priceKopiyky: number; stockQuantity: number }[];
};

export const products: ProductSeed[] = [
  // На вагу: ціна за 1 кг, залишок у грамах
  {
    title: "Сухий корм для дорослих котів, на вагу",
    sku: "PM-0001",
    category: "food",
    animals: ["cat"],
    brand: "optimeal",
    unit: "kg",
    priceKopiyky: 18900,
    stockQuantity: 25000,
    minGrams: 200,
    stepGrams: 100,
    badges: ["hit"],
    composition: "Курка, рис, кукурудза, жир птиці, вітаміни та мінерали.",
  },
  {
    title: "Сухий корм для собак середніх порід, на вагу",
    sku: "PM-0002",
    category: "food",
    animals: ["dog"],
    brand: "klub-4-lapy",
    unit: "kg",
    priceKopiyky: 14500,
    stockQuantity: 40000,
    badges: ["new"],
  },
  {
    title: "Деревний наповнювач, на вагу",
    sku: "PM-0003",
    category: "wood",
    animals: ["cat", "rodent"],
    unit: "kg",
    priceKopiyky: 4500,
    stockQuantity: 30000,
    minGrams: 1000,
    stepGrams: 500,
  },

  // З варіантами фасування: ціна й залишок — у варіантах
  {
    title: "Сухий корм для стерилізованих котів",
    sku: "PM-0004",
    category: "food",
    animals: ["cat"],
    brand: "royal-canin",
    priceKopiyky: 32900,
    stockQuantity: 0,
    badges: ["hit"],
    variants: [
      { label: "400 г", sku: "PM-0004-0400", priceKopiyky: 32900, stockQuantity: 8 },
      { label: "2 кг", sku: "PM-0004-2000", priceKopiyky: 129900, stockQuantity: 3 },
    ],
  },
  {
    title: "Силікагелевий наповнювач без запаху",
    sku: "PM-0005",
    category: "silica",
    animals: ["cat"],
    brand: "miau",
    priceKopiyky: 24900,
    stockQuantity: 0,
    badges: ["promo"],
    promoLabel: "3+1",
    variants: [
      { label: "3,8 л", sku: "PM-0005-38", priceKopiyky: 24900, stockQuantity: 12 },
      { label: "7,6 л", sku: "PM-0005-76", priceKopiyky: 44900, stockQuantity: 0 },
    ],
  },

  // Поштучно
  {
    title: "Вологий корм для котів, пауч 85 г",
    sku: "PM-0006",
    category: "food",
    animals: ["cat"],
    brand: "optimeal",
    priceKopiyky: 3900,
    stockQuantity: 120,
    badges: ["promo"],
    promoLabel: "3+1",
  },
  { title: "Жувальні палички для собак", sku: "PM-0007", category: "treats", animals: ["dog"], brand: "klub-4-lapy", priceKopiyky: 8900, stockQuantity: 40, badges: ["hit", "new"] },
  { title: "Гумовий м'ячик для собак", sku: "PM-0008", category: "toys", animals: ["dog"], priceKopiyky: 12500, stockQuantity: 0 },
  { title: "Іграшка-вудочка з пір'ям для котів", sku: "PM-0009", category: "toys", animals: ["cat"], priceKopiyky: 9900, stockQuantity: 15, badges: ["hit"] },
  { title: "Шлейка для собак, розмір M", sku: "PM-0010", category: "harnesses", animals: ["dog"], priceKopiyky: 34900, stockQuantity: 6, badges: ["hit"] },
  { title: "Нашийник для котів зі світловідбивачем", sku: "PM-0011", category: "collars", animals: ["cat"], priceKopiyky: 15900, stockQuantity: 0 },
  { title: "Зерновий корм для папуг, 500 г", sku: "PM-0012", category: "food", animals: ["parrot"], priceKopiyky: 7900, stockQuantity: 30, badges: ["hit"] },
  { title: "Сіно для гризунів, 500 г", sku: "PM-0013", category: "hay", animals: ["rodent"], priceKopiyky: 6500, stockQuantity: 25, badges: ["hit"] },
  { title: "Корм для акваріумних рибок, пластівці 100 мл", sku: "PM-0014", category: "food", animals: ["fish"], priceKopiyky: 11900, stockQuantity: 18 },
  {
    title: "Лежанка для котів і малих собак",
    sku: "PM-0015",
    category: "beds",
    animals: ["cat", "dog"],
    priceKopiyky: 69900,
    oldPriceKopiyky: 79900,
    stockQuantity: 2,
    badges: ["new", "promo"],
    promoLabel: "−12%",
  },
  { title: "Дряпка-стовпчик для котів", sku: "PM-0016", category: "scratchers", animals: ["cat"], priceKopiyky: 45900, stockQuantity: 0 },
  { title: "Гіпоалергенний шампунь для собак", sku: "PM-0017", category: "shampoos", animals: ["dog"], priceKopiyky: 21900, stockQuantity: 9 },
  { title: "Кігтеріз для котів і собак", sku: "PM-0018", category: "nail-clippers", animals: ["cat", "dog"], priceKopiyky: 18900, stockQuantity: 7 },
  // Чернетка: не має бути видно в публічному API
  { title: "Клітка для гризунів, 60 см", sku: "PM-0019", category: "cages", animals: ["rodent"], priceKopiyky: 189900, stockQuantity: 1, status: "draft" },
];
