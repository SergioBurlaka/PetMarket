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
  /** Опис простим текстом; абзаци — через порожній рядок (у Lexical перетворює seed) */
  description?: string;
  status?: "draft" | "published";
  variants?: {
    label: string;
    sku: string;
    priceKopiyky: number;
    stockQuantity: number;
    /** Обсяг фасування в г або мл — для ціни за кг / л */
    packAmount?: number;
    packUnit?: "g" | "ml";
  }[];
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
    stepGrams: 10,
    badges: ["hit"],
    composition: "Курка, рис, кукурудза, жир птиці, вітаміни та мінерали.",
    description:
      "Повнораціонний сухий корм для дорослих котів. Можна взяти стільки, скільки потрібно, — зручно, щоб спробувати корм перед покупкою великої пачки.\n\nДенну норму розділіть на 2–3 годування; свіжа вода має бути доступна завжди.",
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
    stepGrams: 10,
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
    stepGrams: 10,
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
    composition: "Птиця, рис, кукурудза, рослинна клітковина, риб’ячий жир, вітаміни та мінерали.",
    description:
      "Повнораціонний сухий корм для стерилізованих котів. Помірна калорійність допомагає тримати вагу, а клітковина підтримує травлення.\n\nПереводьте на новий корм поступово, протягом 5–7 днів.",
    variants: [
      { label: "400 г", sku: "PM-0004-0400", priceKopiyky: 32900, stockQuantity: 8, packAmount: 400, packUnit: "g" },
      { label: "2 кг", sku: "PM-0004-2000", priceKopiyky: 129900, stockQuantity: 3, packAmount: 2000, packUnit: "g" },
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
    description:
      "Силікагелевий наповнювач без запаху добре вбирає вологу й тримає запахи. Достатньо додавати свіжий наповнювач і раз на 2–3 тижні повністю міняти вміст лотка.",
    variants: [
      { label: "3,8 л", sku: "PM-0005-38", priceKopiyky: 24900, stockQuantity: 12, packAmount: 3800, packUnit: "ml" },
      { label: "7,6 л", sku: "PM-0005-76", priceKopiyky: 44900, stockQuantity: 0, packAmount: 7600, packUnit: "ml" },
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
  { title: "Гіпоалергенний шампунь для собак", sku: "PM-0017", category: "shampoos", animals: ["dog"], priceKopiyky: 21900, stockQuantity: 9, badges: ["hit"] },
  { title: "Кігтеріз для котів і собак", sku: "PM-0018", category: "nail-clippers", animals: ["cat", "dog"], priceKopiyky: 18900, stockQuantity: 7 },
  // Чернетка: не має бути видно в публічному API
  { title: "Клітка для гризунів, 60 см", sku: "PM-0019", category: "cages", animals: ["rodent"], priceKopiyky: 189900, stockQuantity: 1, status: "draft" },

  // Каталог: корми різних брендів, цін і наявності — щоб було на чому перевіряти фільтри
  { title: "Сухий корм для кошенят, 400 г", sku: "PM-0020", category: "food", animals: ["cat"], brand: "royal-canin", priceKopiyky: 34900, stockQuantity: 10, badges: ["new"] },
  { title: "Сухий корм для літніх котів, 1,5 кг", sku: "PM-0021", category: "food", animals: ["cat"], brand: "royal-canin", priceKopiyky: 59800, stockQuantity: 0 },
  { title: "Сухий корм для котів з чутливим травленням, 2 кг", sku: "PM-0022", category: "food", animals: ["cat"], brand: "optimeal", priceKopiyky: 54000, oldPriceKopiyky: 63500, stockQuantity: 6, badges: ["promo"], promoLabel: "−15%" },
  { title: "Сухий корм для котів з індичкою, 4 кг", sku: "PM-0023", category: "food", animals: ["cat"], brand: "optimeal", priceKopiyky: 102000, stockQuantity: 4 },
  { title: "Сухий корм з куркою для котів, 10 кг", sku: "PM-0024", category: "food", animals: ["cat"], brand: "miau", priceKopiyky: 138000, stockQuantity: 2 },
  { title: "Вологий корм для котів з яловичиною, пауч 100 г", sku: "PM-0025", category: "food", animals: ["cat"], brand: "miau", priceKopiyky: 2900, stockQuantity: 200 },
  { title: "Вологий корм для кошенят, банка 200 г", sku: "PM-0026", category: "food", animals: ["cat"], brand: "klub-4-lapy", priceKopiyky: 6900, oldPriceKopiyky: 7900, stockQuantity: 48 },
  {
    title: "Сухий корм для котів з лососем, на вагу",
    sku: "PM-0027",
    category: "food",
    animals: ["cat"],
    brand: "klub-4-lapy",
    unit: "kg",
    priceKopiyky: 18600,
    stockQuantity: 12000,
    minGrams: 200,
    stepGrams: 10,
  },
  {
    title: "Сухий корм для собак великих порід",
    sku: "PM-0028",
    category: "food",
    animals: ["dog"],
    brand: "royal-canin",
    priceKopiyky: 89900,
    stockQuantity: 0,
    variants: [
      { label: "4 кг", sku: "PM-0028-04", priceKopiyky: 89900, stockQuantity: 5, packAmount: 4000, packUnit: "g" },
      { label: "15 кг", sku: "PM-0028-15", priceKopiyky: 289900, stockQuantity: 1, packAmount: 15000, packUnit: "g" },
    ],
  },
  { title: "Сухий корм для цуценят дрібних порід, 2 кг", sku: "PM-0029", category: "food", animals: ["dog"], brand: "royal-canin", priceKopiyky: 64900, stockQuantity: 7, badges: ["new"] },
  { title: "Сухий корм для собак з ягням, 3 кг", sku: "PM-0030", category: "food", animals: ["dog"], brand: "optimeal", priceKopiyky: 58900, oldPriceKopiyky: 69900, stockQuantity: 9 },
  { title: "Сухий корм для активних собак, 12 кг", sku: "PM-0031", category: "food", animals: ["dog"], brand: "klub-4-lapy", priceKopiyky: 159900, stockQuantity: 0 },
  { title: "Вологий корм для собак з куркою, банка 400 г", sku: "PM-0032", category: "food", animals: ["dog"], brand: "klub-4-lapy", priceKopiyky: 7400, stockQuantity: 60 },
  {
    title: "Сухий корм для собак з яловичиною, на вагу",
    sku: "PM-0033",
    category: "food",
    animals: ["dog"],
    brand: "miau",
    unit: "kg",
    priceKopiyky: 9900,
    stockQuantity: 50,
    minGrams: 500,
    stepGrams: 10,
  },
  { title: "Корм для хвилястих папуг з фруктами, 1 кг", sku: "PM-0034", category: "food", animals: ["parrot"], priceKopiyky: 13900, stockQuantity: 14 },
  { title: "Корм для великих папуг, 750 г", sku: "PM-0035", category: "food", animals: ["parrot"], priceKopiyky: 18900, stockQuantity: 0 },
  { title: "Корм для кроликів і морських свинок, 1 кг", sku: "PM-0036", category: "food", animals: ["rodent"], priceKopiyky: 11500, stockQuantity: 22 },
  { title: "Корм для хом'ячків, 500 г", sku: "PM-0037", category: "food", animals: ["rodent"], priceKopiyky: 6900, stockQuantity: 19 },
  { title: "Корм для золотих рибок, гранули 250 мл", sku: "PM-0038", category: "food", animals: ["fish"], priceKopiyky: 14900, stockQuantity: 11 },
  { title: "Силікагелевий наповнювач з ароматом лаванди, 3,8 л", sku: "PM-0039", category: "silica", animals: ["cat"], brand: "miau", priceKopiyky: 27900, stockQuantity: 16 },
  { title: "Бентонітовий наповнювач, що грудкується, 5 кг", sku: "PM-0040", category: "bentonite", animals: ["cat"], priceKopiyky: 21900, stockQuantity: 20 },
  { title: "Соєвий наповнювач, що змивається, 6 л", sku: "PM-0041", category: "soy", animals: ["cat"], priceKopiyky: 32900, stockQuantity: 0 },
  { title: "Ласощі для котів, подушечки з куркою, 60 г", sku: "PM-0042", category: "treats", animals: ["cat"], brand: "optimeal", priceKopiyky: 5900, stockQuantity: 35 },
  { title: "Ласощі для собак, сушена яловичина, 100 г", sku: "PM-0043", category: "treats", animals: ["dog"], brand: "klub-4-lapy", priceKopiyky: 12900, stockQuantity: 12 },
];
