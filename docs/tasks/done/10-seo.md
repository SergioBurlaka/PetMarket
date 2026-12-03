# Завдання 10 — SEO перед запуском

> Спец написано в чаті claude.ai; реалізація — `/feature docs/tasks/10-seo.md`.
> **Макет картинки для соцмереж:** https://claude.ai/artifact/57anX7Ukej9fGy5wLJWzj8#artboard-OgImage
> Уже є (не переробляти, лише перевірити): `metadataBase` з `SITE_URL` (`src/lib/siteUrl.ts`), `robots.ts`,
> title/description/canonical каталогу й категорій (`src/lib/catalog/seo.ts`), `noindex` для фільтрів, кошика, оформлення,
> подяки й пошуку, OpenGraph і JSON-LD `Product` на сторінці товару, JSON-LD хлібних крихт, метадані текстових сторінок.

## Мета

Коли сайт вийде на домен, Google має швидко знайти всі товари й категорії, показати їх з ціною й наявністю,
а сам магазин — як три точки в Запоріжжі. Посилання, якими діляться в Telegram/Viber/Instagram, — з красивою карткою.
І навпаки: тестовий сервер чи локальна копія **не повинні** потрапити в пошук.

## Рішення

### 1. Вимикач індексації (захист від випадкової індексації)
- Нова серверна змінна `SITE_INDEXING` (`on` | будь-що інше). За замовчуванням **вимкнено**.
- Вимкнено → `robots.ts` віддає `Disallow: /` для всіх, у `<head>` усіх сторінок `robots: { index: false, follow: false }`
  (через `metadata` кореневого layout), sitemap не посилається з robots.
- Увімкнено → як зараз (`Disallow: /admin`, `/np/`) + рядок `Sitemap: {SITE_URL}/sitemap.xml`.
- Чиста функція `indexingEnabled(env)` + тест. `.env.example`: `SITE_INDEXING=` з коментарем «on — лише на бойовому домені».
- README, розділ про запуск: «Перед запуском: `SITE_URL=https://…`, `SITE_INDEXING=on`».

### 2. Sitemap — `src/app/sitemap.ts`
- Головна, `/catalog`, усі категорії з опублікованими товарами (повний шлях `/catalog/a/b`), сторінки тварин (`/dog`, …),
  усі опубліковані товари (`/product/{slug}`, без `?pack`), п'ять текстових сторінок.
- **Не включати:** пошук, кошик, оформлення, подяку, обране, сторінки з фільтрами чи `?page`, адмінку.
- `lastModified` — `updatedAt` документа (для категорій і тварин — найновіший `updatedAt` їхніх товарів, якщо просто);
  для товарів — `images` з першим фото (абсолютний URL), якщо Next 16 це підтримує в `MetadataRoute.Sitemap`.
- Дані — Local API, лише опубліковане; результат кешується `cached(…, [TAGS.products, TAGS.categories, TAGS.animals, TAGS.pages])`.
- Рендер на запиті (`connection()`), а не під час `build` — build не ходить у БД (як решта сайту).
- Посилання будуються тими самими функціями, що й на сайті (не дублювати логіку шляхів).

### 3. Дані про магазин для Google — JSON-LD
- **Головна:** `Organization` (назва, `url`, `logo` — `/icon-512.png`, `sameAs` — Instagram з налаштувань, `telephone` з налаштувань).
- **Головна й `/about`:** для кожного магазину з колекції `stores` — `PetStore` (`name` «My Pets Shop — {адреса}»,
  `address` як `PostalAddress` з `addressLocality: "Запоріжжя"`, `addressCountry: "UA"`, `geo` з `lat`/`lng`, якщо задані,
  `telephone` магазину або загальний, `parentOrganization` → Organization).
  Графік: поле `hours` — вільний текст, тому `openingHours` **не генерувати**, доки немає структурованого графіка (див. «Поза межами»).
- Компонент `JsonLd` уже є в хлібних крихтах — перевикористати; дані — чисті функції в `src/lib/seo/structuredData.ts` + тести.
- Перевірити наявний `Product`: `availability` (`InStock` / `PreOrder` / `OutOfStock` — як на сторінці), `priceCurrency: "UAH"`,
  ціна в гривнях (з копійок), `url` — canonical. Виправити, якщо щось не так.

### 4. Картки для соцмереж і месенджерів (OpenGraph)
- **Загальна картинка сайту** — `src/app/(frontend)/opengraph-image.tsx` через `next/og` (`ImageResponse`), 1200×630,
  **як на макеті** https://claude.ai/artifact/57anX7Ukej9fGy5wLJWzj8#artboard-OgImage :
  фон `pink`; ліворуч біле коло 280 px з лапкою `navy` 168 px і м'якою тінню; праворуч «MY PETS» (112 px, 800, `navy`),
  «SHOP» (44 px, 700, `coral`, розрядка 14 px), рядок «Зоомагазин у Запоріжжі» (36 px, 700, `ink`) і пігулка `navy`
  з білим текстом «Самовивіз · Нова Пошта по Україні» (26 px, 500); велика бліда лапка `pink-soft` у правому нижньому куті, обрізана краєм.
  Поля 88 px. Шрифт Onest 500/700/800 (TTF у репо поруч із генератором або з Google Fonts під час генерації — як надійніше в Next 16).
  Кольори — з токенів (тут допустимі hex у коді генератора, з коментарем «дзеркало токенів»).
- У кореневому `metadata`: `openGraph` (`siteName: "My Pets Shop"`, `locale: "uk_UA"`, `type: "website"`) і `twitter: { card: "summary_large_image" }`.
- Товар із фото — як зараз (фото товару); **товар без фото** — загальна картинка (зараз у нього картинки немає взагалі).
- Категорії, тварини, текстові сторінки, головна — загальна картинка + свій `title`/`description`.

### 5. Метадані, яких бракує
- **Головна:** `alternates.canonical: "/"`.
- **Сторінка тварини й категорії:** перевірити, що `title` унікальний («Корм для котів — купити в Запоріжжі | My Pets Shop»).
- **Обране:** сторінка `/favorites` — окреме завдання `10a-favorites.md`; у sitemap не додавати, `noindex` задає 10a.
- **Google Search Console:** змінна `GOOGLE_SITE_VERIFICATION` → `metadata.verification.google` (порожня — тег не виводиться).
- `manifest.webmanifest` — без змін; `theme_color` уже бренд.

### 6. Прибирання
- `public/`: видалити залишки шаблону Next (`file.svg`, `globe.svg`, `next.svg`, `vercel.svg`, `window.svg`), якщо ніде не використовуються
  (перевірити grep). Видалення в репо — з дозволу людини (див. правила).

## Тести (Vitest)
- `indexingEnabled`: `on` → true; порожньо, `off`, `ON ` з пробілами (вирішити й задокументувати), відсутня → false.
- Збирання sitemap — чиста функція від даних (товари, категорії, тварини, сторінки) → список URL: без чернеток, без службових сторінок,
  повні шляхи категорій, абсолютні адреси.
- `organizationJsonLd`, `petStoreJsonLd`: усі поля; без `lat/lng` — без `geo`; без телефону — без `telephone`.
- `productJsonLd`: три стани наявності, товар на вагу, фасування.

## Перевірка (критерії готовності)
- [ ] Без `SITE_INDEXING=on`: `/robots.txt` — `Disallow: /`; у `<head>` будь-якої сторінки `noindex, nofollow`.
- [ ] З `SITE_INDEXING=on`: `/robots.txt` з `Sitemap:`; сторінки індексуються, крім уже закритих (фільтри, кошик, оформлення, пошук).
- [ ] `/sitemap.xml` валідний XML; містить головну, каталог, категорії, тварин, усі опубліковані товари, текстові сторінки;
      не містить чернеток, пошуку, кошика; адреси абсолютні від `SITE_URL`.
- [ ] Новий опублікований товар з'являється в sitemap після збереження (кеш інвалідовано); знятий з публікації — зникає.
- [ ] JSON-LD на головній (`Organization` + 3 `PetStore`), `/about` (3 `PetStore`), товарі (`Product`) — без помилок
      у валідаторі schema.org (перевірка людиною: https://validator.schema.org/ — вставити HTML сторінки).
- [ ] `/opengraph-image` віддає PNG 1200×630 у бренді; на головній, категорії й товарі без фото `og:image` веде на неї; у товару з фото — фото.
- [ ] `browser-checker`: зчитати `<head>` (title, description, canonical, robots, og:*) для `/`, `/catalog`, однієї категорії, `/cat`,
      товару з фото й без, `/delivery`, `/search?q=корм`, `/cart` — таблицею у звіті.
- [ ] `tsc`, `lint`, `build`, `test` — зелені.

## Поза межами
- Структурований графік магазинів (дні й години полями) і `openingHoursSpecification` — окремо, коли власники дадуть графік.
- Сторінка «Обране» (`/favorites`) — завдання 10a.
- Аналітика (Google Analytics тощо) — потребує банера згоди на cookies; поки не потрібна.
- Відгуки й рейтинги в JSON-LD (відгуків немає).
- Швидкодія (Core Web Vitals) — перевіримо на живому домені через PageSpeed Insights після деплою (завдання 11).
- Англійська / російська версії сайту, `hreflang`.
