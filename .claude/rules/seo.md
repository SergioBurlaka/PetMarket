---
paths:
  - "src/lib/seo/**"
  - "src/app/sitemap.ts"
  - "src/app/robots.ts"
  - "src/app/opengraph-image.tsx"
  - "src/assets/fonts/**"
  - "src/components/JsonLd.tsx"
  - "src/lib/queries/sitemap.ts"
---

# SEO: індексація, sitemap, Open Graph, розмітка магазину

SEO окремих сторінок (title, description, canonical, JSON-LD) — у правилах сторінок: каталог і
`BreadcrumbList` — `catalog-pages.md`, товар (`Product`) — `product-page.md`, пошук — `search.md`,
текстові сторінки — `text-pages.md`. `SITE_URL`, `absoluteUrl`, `metadataBase` — `catalog-pages.md`.
Змінні й ручна перевірка продакшен-збірки — `README.md`.

## Вимикач індексації ← `src/lib/seo/indexing.ts`

- `SITE_INDEXING=on` (пробіли по краях обрізаються, регістр не важить) — індексація ввімкнена
  (`indexingEnabled`); будь-що інше чи порожньо — вимкнена. Вмикається лише на бойовому домені.
- `siteIndexing()` читає `process.env` на кожен виклик — у рантаймі, не «запікається» на build.
  Тому layout і сторінки з `robots` мають `generateMetadata` (функцію), а не об'єкт `metadata`.
- Вимкнено: layout (`src/app/(frontend)/layout.tsx`) ставить `robots: CLOSED_ROBOTS`
  (`noindex, nofollow`) на всі сторінки. Увімкнено — layout `robots` не задає.
- Сторінки зі своїм `robots` (кошик, обране, пошук, каталог з фільтрами — `noindex, follow`) задають його
  через `pageRobots(robots)`: при вимкненій індексації вона повертає `CLOSED_ROBOTS`, бо `robots`
  сторінки інакше перекрив би закритий layout на `follow`. Новій сторінці з власним `robots` —
  теж `pageRobots`. `/checkout` і `/checkout/thanks` закриті завжди (`noindex, nofollow` статично).
- `GOOGLE_SITE_VERIFICATION` (обрізаний) → `verification.google` у layout; порожньо — тегу нема.

## robots.txt ← `src/app/robots.ts`

- `await connection()` — рендер на запиті (`SITE_INDEXING`, `SITE_URL` у рантаймі).
- Вимкнено — `userAgent: *`, `disallow: /`, без `Sitemap`. Увімкнено — `allow: /`,
  `disallow: /admin`, `/np/` (адмінка й проксі Нової Пошти) і `sitemap: absoluteUrl("/sitemap.xml")`.

## sitemap.xml ← `src/app/sitemap.ts`, `src/lib/seo/sitemap.ts`, `src/lib/queries/sitemap.ts`

- `src/app/sitemap.ts`: `await connection()` (build у БД не ходить), паралельно `getSitemapData()`,
  `getCategoryTree()`, `getAnimals()` → `buildSitemap(…, absoluteUrl)`.
- `getSitemapData` — `cached`, ключ `sitemap:data`, теги `products`, `categories`, `animals`, `pages`
  (усі колекції з `populate`; `media` скидає `products` — фото теж оновлюються). Товари — `PUBLISHED`,
  `select` лише `slug`, `status`, `updatedAt`, `category`, `animals`, `images`; фото — перше, розмір
  `full`, запасний `card` (у `populate` потрібен `filename`). Сторінки `pages` — `slug`, `updatedAt`.
  `AS_VISITOR`.
- `buildSitemap` — чиста функція (тести без БД), бере лише `status = published` (подвійний захист).
  Порядок і склад:
  - `/` і `/catalog` — `lastModified` = найновіший `updatedAt` серед усіх товарів;
  - категорії — обхід дерева (батько перед дітьми), адреса `categoryHref`; лише ті, де в категорії
    чи її нащадках є товар; `lastModified` — найновіший товар піддерева;
  - тварини `/{slug}` — лише з товарами; `lastModified` — найновіший їхній товар;
  - товари `/product/{slug}` (без `?pack`) — `lastModified` = `updatedAt`, `images` — перше фото
    (відносний шлях стає абсолютним через `absoluteUrl`, повна адреса лишається);
  - текстові сторінки `/{slug}` — лише `isPageSlug`, `lastModified` = `updatedAt`.
- Нема валідних дат — `lastModified` не пишеться. Пошуку, кошика, обраного, оформлення, фільтрів і `?page`
  у sitemap нема.

## Open Graph ← `src/lib/seo/metadata.ts`, `src/app/opengraph-image.tsx`

- `SITE_TITLE`, `SITE_DESCRIPTION` — метадані сайту за замовчуванням (layout) і головної.
- Next зливає метадані неглибоко: `openGraph` сторінки повністю замінює успадкований (разом із
  `siteName`, `locale`, картинкою). Тому **кожна сторінка будує `openGraph` лише через
  `pageOpenGraph({ title?, description?, url?, image? })`**: `SITE_OPEN_GRAPH` (`siteName` «My Pets
  Shop», `locale` `uk_UA`, `type` `website`) + свої поля; без `image` — `DEFAULT_OG_IMAGE`
  (`/opengraph-image`, 1200×630, `alt` = `SITE_TITLE`).
- Хто викликає: layout (картка сайту для сторінок без свого `openGraph`), головна (`url` `/`, ще
  canonical `/`), `catalogMetadata`, `textPageMetadata`, товар (фото `full` з `alt` назвою товару,
  без фото — загальна картинка), `/cart`, `/favorites`, `/search` (свій `title`).
- `SITE_TWITTER` = `card: summary_large_image` — у layout.
- Картинка `src/app/opengraph-image.tsx` (`ImageResponse` з `next/og`) — у корені `app`, а не в
  `(frontend)`: у route group Next дописує до адреси хеш, а тут адреса стала (`/opengraph-image`;
  тому slug `opengraph-image` — у `RESERVED_TOP_LEVEL_SLUGS`). Генерується на build (без БД), далі
  статичний PNG.
- Шрифти — статичні TTF `src/assets/fonts/Onest-{Medium,Bold,ExtraBold}.ttf` (ваги 500/700/800;
  woff2 і змінний шрифт `ImageResponse` не читає), ліцензія `OFL.txt` поруч. Кольори — `COLORS`,
  дзеркало токенів `globals.css` (генератор не бачить CSS-змінних): **змінюєш токен — зміни й тут**.
- Адмінка Payload має свій `admin.meta.openGraph` (`db-and-seed.md`), ці функції її не стосуються.

## JSON-LD магазину ← `src/lib/seo/structuredData.ts`, `src/components/JsonLd.tsx`

- `JsonLd({ data })` — спільний `<script type="application/ld+json">`, об'єкт чи масив; `<`
  екранується (`<`), щоб текст із CMS не закрив тег. Ним виводять крихти, товар, головна, «Про нас».
- `organizationJsonLd({ phone, instagramUrl })` — `Organization` з `@id` `/#organization`, `name`
  `SHOP_NAME`, `url` `/`, `logo` `/icon-512.png`, `sameAs` — Instagram, `telephone` — загальний.
- `petStoreJsonLd(store, sitePhone)` — `PetStore` з `@id` `/#store-{id}`, назва «My Pets Shop —
  {адреса}», `PostalAddress` (`addressLocality` «Запоріжжя», `addressCountry` `UA`), `geo` — лише
  коли задано й `lat`, і `lng`; `telephone` — телефон магазину, інакше загальний;
  `parentOrganization` — коротке посилання на організацію через той самий `@id`.
- Порожнє поле — властивості нема. `openingHours` не пишеться: `hours` у `stores` — вільний текст.
- Де: головна — `Organization` + `PetStore` на кожен магазин; `/about` (`TextPage`, є магазини) —
  лише `PetStore`.
- Дані: `StoreView.phone` — `normalizePhone` (E.164, не розпізнано — `null`), `StoreView.geo`
  (`getStores`); `SiteView.phone.e164`; `HomeData.phone` (з `getSite`) — `home-and-cache.md`.
