---
paths:
  - "src/components/staff/**"
  - "src/lib/staff*.ts"
  - "src/lib/sitePreview*.ts"
  - "src/components/admin/**"
---

# Персонал на сайті: смужка персоналу, «Редагувати», «Переглянути», шлях назад на сайт

Ролі й доступи — `cms-access.md`. Layout сайту — `home-and-cache.md`. UI і токени — `docs/design-system.md`.

## Вхід

- У нижньому рядку підвалу — «Вхід для персоналу» → `/admin` (`next/link`, `prefetch={false}`,
  `rel="nofollow"`): адмінка — окремий root layout Payload, Next відкриває її повним переходом,
  префетч зайвий. ← `Footer` у `src/components/Sections.tsx`
- Після входу Payload лишає користувача в `/admin`. Покупці акаунтів не мають.

## Смужка персоналу ← `src/components/staff/StaffBar.tsx`

- Клієнтська, у layout сайту над `Header`, всередині `StaffProvider`. **Сервер cookies не читає** —
  сторінки рендеряться й кешуються однаково для всіх; хто залогінений, браузер питає сам після
  гідратації: `GET /api/users/me` (`credentials: "same-origin"`, `cache: "no-store"`).
- Поки відповіді нема, для покупця і при будь-якій помилці (мережа, не-2xx, скасування) —
  `null`, висота не резервується: у покупців макет не зсувається.
- `staffFrom(response)` (`src/lib/staff.ts`, zod) → `{ name, role, roleLabel }` лише для ролей
  `admin`/`manager`; інша роль, нема користувача, чужий формат — `null`. `name` — `name` користувача,
  порожнє — `email`. Підписи ролей — `STAFF_ROLE_LABELS`.
- Зміст: «Ви увійшли як {name} · {роль}»; «Редагувати цю сторінку» (якщо сторінка задала ціль);
  «Нові замовлення: N» → `NEW_ORDERS_ADMIN_URL` (список `orders` з фільтром `status = new`),
  нема нових чи лічильника — «Замовлення» → `/admin/collections/orders`; «Адмінка» → `/admin`;
  «Вийти» — `POST /api/users/logout`, потім `window.location.reload()` (і при помилці).
- Лічильник — `NEW_ORDERS_COUNT_URL` = `/api/orders/count?where[status][equals]=new`, з відповіді
  `totalDocsOf` (ціле ≥ 0, інакше `null`). Запит — лише після того, як `staffFrom` повернув персонал.
  Gotcha: `limit=0` у списку Payload 3 означає «без ліміту», а не «нуль документів» — тому ендпоінт `count`.
- Посилання смужки — звичайні `<a>`, не `next/link` (адмінка — окремий root layout Payload).
- Вигляд: `<nav aria-label="Панель персоналу">`, висота 40 px (`h-10`), `bg-navy text-navy-text`,
  посилання білі, не прилипає, `print:hidden`. На мобільному «Ви увійшли як …» — `sr-only`,
  підписи коротші («Редагувати», «Нові: N»), рядок не переноситься (`overflow-x-auto whitespace-nowrap`).
  Іконки — `user`, `edit`, `box`, `settings`, `logout` з `src/components/Icon.tsx`.

## «Редагувати цю сторінку» ← `src/components/staff/StaffContext.tsx`

- `StaffProvider` тримає ціль `{ href, label }`; `useStaffEditTarget()` її читає (смужка).
- Серверна сторінка рендерить маркер `<StaffEditTarget href label />` — він нічого не показує, кладе
  ціль у контекст в `useEffect` і прибирає при розмонтуванні: на сторінках без маркера (кошик,
  оформлення, подяка) пункту нема. `label` — у `title` посилання: «Редагувати {label} в адмінці».
- Маркери: головна (`adminEditUrl("home")` → `/admin/globals/siteSettings`), товар, категорія,
  тварина (`/admin/collections/{products|categories|animals}/{id}`). ← `adminEditUrl` у `src/lib/staff.ts`
- Маркер отримують усі відвідувачі (сервер про персонал не знає); бачить пункт лише персонал.

## «Переглянути» в адмінці ← `src/lib/sitePreview.ts`

- `admin.preview` у `products`, `categories`, `animals` повертає відносну адресу сторінки сайту
  (сайт і адмінка на одному домені); `null` — Payload кнопку не показує.
- Товар — `/product/{slug}` лише для `status: "published"`; чернетка — `null` (сторінка була б 404).
- Тварина — `/{slug}`.
- Категорія — `categoryHref` з дерева (`/catalog/{slug предків}/{slug}`); `preview` у
  `src/collections/Categories.ts` читає всі категорії (`pagination: false`, лише `name`/`slug`/`parent`).
  Якщо поточної категорії нема в списку (щойно збережена) — береться сам документ.
- Без `slug` — `null`.

## З адмінки на сайт ← `src/components/admin/BackToSite.tsx`

- Один серверний компонент у двох місцях `admin.components` (`src/payload.config.ts`):
  `afterLogin` — «← Повернутися на сайт» під формою входу; `afterNavLinks` (`clientProps:
  { variant: "nav" }`) — «На сайт» у бічному меню після груп колекцій, над кнопками
  налаштувань і виходу. На `/admin/forgot` і `/admin/reset` Payload `afterLogin` не рендерить.
- Звичайний `<a href="/">` (з `eslint-disable` для `no-html-link-for-pages`): потрібен повний
  перехід з root layout Payload на сайт.
- Стилі — `BackToSite.css`, лише CSS-змінні теми Payload (`--theme-elevation-800/1000`, `--base`),
  тож працюють і в темній темі адмінки; hex немає.
- Після зміни шляху чи експорту — `npm run generate:importmap` (`db-and-seed.md`).
