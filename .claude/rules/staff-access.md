---
paths:
  - "src/components/staff/**"
  - "src/lib/staff*.ts"
  - "src/lib/sitePreview*.ts"
  - "src/components/admin/**"
  - "src/app/(payload)/custom.scss"
---

# Персонал на сайті: смужка персоналу, «Редагувати», «Переглянути», шлях назад на сайт, сторінки входу в адмінку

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
- Персонал, що ввів пароль, але не код 2FA: `/api/users/me` повертає користувача, `orders` — 403, тож
  смужка є, але без лічильника («Замовлення»). Посилання в адмінку з query (як `NEW_ORDERS_ADMIN_URL`),
  відкрите до коду, після коду веде на ту саму сторінку без query — список без фільтра
  (`staff-auth-security.md`, «Обмеження»).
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
  тварина, текстова сторінка (`/admin/collections/{products|categories|animals|pages}/{id}`).
  ← `adminEditUrl` у `src/lib/staff.ts`
- Маркер отримують усі відвідувачі (сервер про персонал не знає); бачить пункт лише персонал.

## «Переглянути» в адмінці ← `src/lib/sitePreview.ts`

- `admin.preview` у `products`, `categories`, `animals`, `pages` повертає відносну адресу сторінки сайту
  (сайт і адмінка на одному домені); `null` — Payload кнопку не показує.
- Товар — `/product/{slug}` лише для `status: "published"`; чернетка — `null` (сторінка була б 404).
- Тварина — `/{slug}`.
- Текстова сторінка — `/{slug}` (`pagePreviewUrl`), лише для п'яти відомих slug (`isPageSlug`), інакше `null`.
- Категорія — `categoryHref` з дерева (`/catalog/{slug предків}/{slug}`); `preview` у
  `src/collections/Categories.ts` читає всі категорії (`pagination: false`, лише `name`/`slug`/`parent`).
  Якщо поточної категорії нема в списку (щойно збережена) — береться сам документ.
- Без `slug` — `null`.

## З адмінки на сайт ← `src/components/admin/BackToSite.tsx`

- Один серверний компонент у двох місцях `admin.components` (`src/payload.config.ts`):
  `afterLogin` (перший, перед `LoginFooter`) — «← Повернутися на сайт» під карткою входу; `afterNavLinks` (`clientProps:
  { variant: "nav" }`) — «На сайт» у бічному меню після груп колекцій, над кнопками
  налаштувань і виходу. На `/admin/forgot` і `/admin/reset` Payload `afterLogin` не рендерить.
- Звичайний `<a href="/">` (з `eslint-disable` для `no-html-link-for-pages`): потрібен повний
  перехід з root layout Payload на сайт.
- Стилі — `BackToSite.css`, без hex. Варіант `nav` — CSS-змінні теми Payload
  (`--theme-elevation-800/1000`, `--base`), працює і в темній темі адмінки. Варіант `login` — біла
  пігулка 44 px на бренд-змінних `--mps-*` (`custom.scss`; hover/фокус — фон `--mps-mist`, фокус —
  рамка 2px navy): сторінка входу однакова в обох темах.
- Після зміни шляху чи експорту — `npm run generate:importmap` (`db-and-seed.md`).

## Сторінки входу в адмінку ← `src/app/(payload)/custom.scss`, `src/components/admin/`

- `admin.components` у `src/payload.config.ts`: `graphics.Logo` → `AdminLogo`, `graphics.Icon` →
  `AdminIcon`, `beforeLogin` → `LoginIntro`, `afterLogin` → `[BackToSite, LoginFooter]`. Усі
  серверні, без Tailwind (адмінка його не підключає); стилі логотипа й іконки — `AdminBrand.css`.
- `AdminLogo` — лапка `PawLogo` (`@/components/Icon`, та сама, що в `Logo` сайту) на рожевому
  квадраті 60×60 + «MY PETS» / «SHOP»; звичайний `<a href="/">` з `aria-label="My Pets Shop — на сайт"`.
  Payload рендерить `Logo` лише на login і verify (підтвердження email, вимкнене); на екранах 2FA
  логотипа нема.
- `AdminIcon` — лапка на рожевому квадраті 18×18: Payload показує `graphics.Icon` першою «крихтою»
  в шапці адмінки (посилання на дашборд), відводить 18×18 з `overflow: hidden` — більше обріжеться.
  У бічному меню іконки нема (там «На сайт»).
- `LoginIntro` — «Вхід для персоналу» + «Адмінка магазину: товари, залишки, замовлення.»;
  `LoginFooter` — «© {поточний рік} My Pets Shop · Запоріжжя» (`new Date()` на кожен запит).
- **Брендовані лише сторінки входу** (`/admin/login`, `/admin/forgot`, `/admin/reset/<токен>`) і екрани
  2FA (розділ нижче); решта адмінки й `admin.theme` не змінені. Область — SCSS-змінна `$auth` =
  `.template-minimal:is(.login, :has(.forgot-password__form), :has(.reset-password__wrap), :has(input[name='token']))`:
  reset не має класу сторінки (клас береться з токена URL); forgot — лише з формою (залогіненому
  Payload показує там інший вміст у кольорах теми, його не чіпаємо). Фон `html`/`body` і тости —
  через `$auth-page` = `:is(html, body):has(…)` (`:has` не вкладається в `:has`).
- CSS Payload лежить у `@layer payload-default`, `custom.scss` — поза шарами: перемагає без
  `!important`. Кольори — явні `var(--mps-*)` (дзеркало токенів, `docs/design-system.md`), тож вхід
  однаковий у світлій і темній темі. Шрифт Onest 400–800 — `@import` Google Fonts на початку файлу
  (layout адмінки згенерований Payload, `next/font` не підходить).
- Картка: на login — `::before` обгортки `.template-minimal__wrap` на рядках 2–3 сітки (`LoginIntro`
  і форма — сусіди без спільної обгортки; порядок DOM і Tab лишається payload-івський); на
  forgot/reset — сама `.forgot-password__form` / `.reset-password__wrap`. Фон `mist-strong`, дві
  декоративні лапки — `::before`/`::after` області (`mask`, `pointer-events: none`).
- Шрифти й радіуси — лише `var(--mps-text-*)` / `var(--mps-radius-*)` (дзеркало шкали сайту,
  `docs/design-system.md`, «Шкала»; перевіряє `npm run lint:design`). Виняток — «На сайт» у меню
  (`BackToSite.css`, 17.5 px як посилання меню Payload, позначка `design-scale-ignore`).
- Поля `.field-type.email/.password/.confirm-password`: 52 px, радіус 12, фокус — рамка 2px navy +
  ореол 4px lavender, помилка — рамка 2px coral-ink + фон error-soft. Підказка валідації
  `.field-error.tooltip` — у потоці між підписом і полем, з переносом, `display: block` явно (Payload
  до 1024 px ховає всі `.tooltip`). Кнопка `.btn--style-primary` — пігулка navy 54 px на всю ширину.
- Класи Payload (`.field-type`, `.btn--style-primary`, `.field-error.tooltip`, `.payload-toast-*`) —
  перевірити при оновленні Payload.

### Погоджені відхилення від специфікації (`docs/tasks/06c-admin-branding.md`)

- **Помилка входу — лише тост Payload** (inline-блоку в формі Payload не має): токени `error-*`,
  радіус 12, лише на сторінках входу; позиція — як у всій адмінці (правий нижній кут). Власний
  view входу заради одного блоку не робимо.
- **`/admin/forgot` і reset — без логотипа**: Payload рендерить `Logo` лише на login і verify
  (підтвердження email); логотип через псевдоелемент не робимо. Картка, поля, кнопка, фон і
  шрифт — як на login.
- **`graphics.Icon` — у шапці адмінки**, не в бічному меню (так рендерить Payload 3).
- **Кольори помилки — токени `error-*`**, а не значення з макета: макет був «на око», токени головніші.

## Екрани 2FA ← `src/components/admin/StaffTotpViews.tsx`, `TotpLogoutButton.tsx`, `custom.scss`

Логіка 2FA (плагін `payload-totp`, доступи, ліміти, скидання) — `staff-auth-security.md`.

- `/admin/setup-totp` (QR, «Ввести ключ вручну», поле коду) і `/admin/verify-totp` (поле коду) —
  view плагіна, підмінені `staffTotpViews` на `StaffTotpSetup`/`StaffTotpVerify`: викликають
  `TOTPSetup`/`TOTPVerify` з `payload-totp/rsc` і дописують `TotpLogoutButton` останньою дитиною
  `MinimalTemplate` (`cloneElement`). Своїх слотів плагін не має — перевіряти при оновленні плагіна.
- `src/proxy.ts` ставить заголовок **запиту** `x-pathname` = `pathname` на `/admin` і `/admin/*`
  (значення клієнта перезаписується): з нього Provider плагіна знає сторінку й не зациклює редирект на
  екран коду.
- «Вийти» (`TotpLogoutButton`, клієнтська) — `POST /api/users/logout`, потім
  `window.location.assign("/admin/login")` (і при помилці): `/admin/logout` плагін повертає на екран
  налаштування. Той самий компонент пропускає Tab із клітинок коду (`input[name='token'] + div input`):
  плагін скасовує будь-яку нецифрову клавішу, тож без цього з клітинок не вийти з клавіатури;
  обробник `keydown` на `window` у фазі capture робить `stopPropagation` лише для Tab.
- Стилі: екрани 2FA входять в `$auth`/`$auth-page` за `input[name='token']` (решта класів плагіна —
  хешовані CSS-модулі). Картка — уся `.template-minimal__wrap`: стовпчик по центру, білий фон,
  радіус 24, `max-width: 460px !important` (CSS-модуль плагіна ставить 600px з `!important`, шар не
  перекриває). Клітинки коду (`$otp`) 44×54 (до 480 px — 40×52), рамка `lavender-line`, фокус — рамка
  2px navy + ореол lavender; службові div плагіна (рамка фокуса, світіння) сховані — з нашим розміром
  вони б з'їхали. «Ввести ключ вручну» і «Вийти» (`.staff-totp-logout`, під лінією) — як посилання.
- Тексти — `STAFF_TOTP_UK` у `src/plugins/staffTotp.ts`.

## «Скинути 2FA» ← `src/components/admin/ResetTotpButton.tsx`

- Поле `ui` `totpReset` у `users` (sidebar). Видно лише адміну в чужій картці (новий документ без `id`,
  своя картка, не адмін — `null`); права перевіряє сервер (`POST /api/users/:id/reset-2fa`).
- Підтвердження «Так, скинути 2FA» / «Скасувати»; клавіатура як у `ClearListButton`: фокус на
  «Скасувати», Esc скасовує, після виходу фокус на «Скинути 2FA». Результат — `toast` Payload.
  Кольори — змінні теми Payload (світла й темна тема).
