---
paths:
  - "src/collections/Pages*.ts"
  - "src/lib/pages*.ts"
  - "src/lib/queries/pages.ts"
  - "src/components/content/**"
  - "src/components/admin/CharCounter.tsx"
  - "src/app/(frontend)/delivery/**"
  - "src/app/(frontend)/about/**"
  - "src/app/(frontend)/returns/**"
  - "src/app/(frontend)/privacy/**"
  - "src/app/(frontend)/terms/**"
  - "docs/content/pages-draft.md"
---

# Текстові сторінки й дані продавця

`/delivery`, `/about`, `/returns`, `/privacy`, `/terms`. Доступи — `cms-access.md`. Кеш і підвал —
`home-and-cache.md`. «Редагувати» й «Переглянути» — `staff-access.md`. Seed — `db-and-seed.md`.
Вигляд `.rich-text` і блоків — `docs/design-system.md`.

## Колекція `pages` ← `src/collections/Pages.ts`

- Набір сторінок фіксований: `slug` — `select` з `PAGE_LABELS` (`src/lib/pages.ts`: `delivery`
  «Доставка і оплата», `about` «Про нас», `returns` «Повернення товару», `privacy` «Політика
  конфіденційності», `terms` «Публічна оферта»), `required`, `unique`. Сторінка = маршрут `/{slug}`.
- Поля: `title` (required, H1), `intro` (textarea, необов'язковий підзаголовок), `content`
  (Lexical), `seoDescription` (`maxLength` `SEO_DESCRIPTION_MAX` = 160; під полем — лічильник
  `CharCounter` через `admin.components.afterInput`, `src/components/admin/CharCounter.tsx`: «57 / 160»,
  понад ліміт — «— задовго», кольори — змінні теми Payload).
- Опис поля `content`: «Перед запуском замініть усі [ЗАПОВНИТИ] і [УТОЧНИТИ]».
- Редактор — `pageContentFeatures`: абзац, H2/H3, жирний, маркований і нумерований списки,
  посилання (зовнішні й внутрішні на документи `pages`, `maxDepth: 1`), тулбари. Без зображень і
  блоків. Той самий набір використовує seed для конвертації Markdown.
- Доступ: `read` — anyone, `update` — staff, `create`/`delete` — admin (менеджер править тексти, але
  не створює й не видаляє сторінки).
- Адмінка: група «Сайт» (разом із global `siteSettings`), `useAsTitle: "title"`, сортування за `slug`;
  `admin.preview` — `pagePreviewUrl`. Хуки — `revalidateCollection([TAGS.pages])`.
- `PAGE_SLUGS`, `isPageSlug` — перевірка, що рядок — один із п'яти slug.

## Дані продавця ← `src/globals/SiteSettings.ts`, `src/lib/pages.ts`

- У `siteSettings` — collapsible «Продавець» з плоскими полями `sellerName`, `sellerTaxId`
  (РНОКПП / ЄДРПОУ), `sellerAddress`, `sellerEmail` (`email`). Телефон — наявне поле `phone`.
- `getSite` віддає їх як `SiteView.seller` (`{ name, taxId, address, email }`, тип `Seller`).
- Дані продавця в текстах не дублюються: їх показують блок «Продавець» і підвал.
- **Порожнє поле — рядка нема, жодних заглушок.**
  - `sellerLine({ name, taxId })` — «{name}, РНОКПП {taxId}» або лише назва; без назви — `null`
    (рядка в підвалі нема). Значення обрізаються по краях.
  - `sellerRows(seller, phone)` — рядки блоку «Продавець»: Найменування, РНОКПП, Адреса, Телефон
    (посилання `tel:`), Email (`mailto:`). Без жодного поля продавця — `[]` (телефон сам блоку не створює).
- `LEGAL_PAGES` = `privacy`, `terms` — сторінки з «Оновлено: …» і блоком «Продавець».
- `formatUpdatedAt(iso)` — «3 грудня 2026» (`uk-UA`, `Europe/Kyiv`, без «р.»); некоректна дата — `null`.

## Запит ← `src/lib/queries/pages.ts`

- `getPage(slug)` → `PageView | null` (`id`, `slug`, `title`, `intro`, `content`, `seoDescription`,
  `updatedAt`; порожні рядки → `null`). `cached`, тег `pages`, ключ `pages:bySlug`; `AS_VISITOR`;
  `depth: 1` — внутрішні посилання приходять зі slug цільової сторінки.

## Маршрути ← `src/app/(frontend)/{slug}/page.tsx`, `src/components/content/TextPage.tsx`

- П'ять окремих статичних маршрутів — тонкі обгортки: `generateMetadata = () => textPageMetadata(slug)`
  і `<TextPage slug />`. Динамічного `/[slug]` нема: верхній рівень зайнятий `/[animal]`; slug сторінок
  є в `RESERVED_TOP_LEVEL_SLUGS` (`catalog-pages.md`).
- `TextPage` і `textPageMetadata` викликають `await connection()` (build без БД). Нема сторінки в БД
  (видалив адміністратор) → `notFound()`, метадані — `{}`.
- Метадані: `title` «{title} | My Pets Shop», `description` — `seoDescription`, інакше `intro`;
  canonical — `/{slug}` (абсолютний через `metadataBase`), `openGraph` — `pageOpenGraph` з `url` `/{slug}`
  і загальною картинкою сайту. Сторінки є в `sitemap.xml` (`seo.md`).
- `/about` з магазинами — JSON-LD `PetStore` на кожен (`petStoreJsonLd`, `seo.md`).
- Склад сторінки: `StaffEditTarget` (`adminEditUrl("page", id)`); `Breadcrumbs` «Головна › {title}»
  (з JSON-LD `BreadcrumbList`); колонка `max-w-[760px]`: H1 (`text-2xl` 28 px, від `sm` — `text-4xl` 48 px), `intro`,
  `RichTextContent`; на `LEGAL_PAGES` — «Оновлено: {дата}» (іконка `clock`, `<time dateTime>`) і
  `SellerBlock`; плашка «Залишились питання?» — кнопки телефону й Instagram з `getSite`, без обох —
  плашки нема.
- Блок магазинів (`Stores` з `src/components/Sections.tsx`, проп `title`) — лише на сторінках зі
  `STORES_TITLE`: `/delivery` — «Де забрати замовлення», `/about` — «Наші магазини»; `getStores()`
  викликається лише для них. Магазинів нема — блоку нема.
- `RichTextContent` (`src/components/content/RichTextContent.tsx`) — `RichText` Payload з
  `LinkJSXConverter`: внутрішнє посилання → `/{slug}` цільової сторінки, без slug — `/`. Клас
  `rich-text` (стилі в `globals.css` на токенах, розміри — `var(--text-*)` шкали, без
  `@tailwindcss/typography`), `disableIndent`,
  `disableTextAlign`.

## Посилання на сторінки

- Підвал: `/privacy`, `/terms` і рядок продавця — `home-and-cache.md`.
- Оформлення: рядок згоди під кнопкою — `checkout.md`.
- Сторінка товару: у вкладці «Доставка і оплата» — «Детальніше про доставку й оплату» → `/delivery`
  (`product-page.md`).

## Чернетки текстів ← `docs/content/pages-draft.md`, `src/lib/pagesDraft.ts`

- Формат: розділ `## slug: <slug>`, далі рядки `- title: …`, `- intro: …`, `- seoDescription: …`,
  потім текст Markdown.
- `parsePagesDraft(source)` → `PageDraft[]`; невідомий slug чи розділ без `title` — помилка (seed
  не пропускає сторінку мовчки). Текст: рядки `>` (нотатки для власників) і `---` відкидаються;
  заголовки `###`…`######` піднімаються на рівень (`###` → H2); рядки, перенесені всередині абзацу
  чи пункту списку, склеюються пробілом.
- Тексти містять `[ЗАПОВНИТИ]` / `[УТОЧНИТИ]` — власники замінюють їх в адмінці до запуску (`README.md`,
  «Перед запуском»).
