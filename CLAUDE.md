# My Pets Shop — нотатки для Claude Code

- Інтернет-магазин зоотоварів (3 магазини, Запоріжжя). Проєкт для резюме — код має бути чистим і пояснюваним.
- Стек: Next.js 16 App Router + React 19 + TypeScript + Tailwind v4 + Payload CMS 3 + PostgreSQL 17
  (версії й запуск — `README.md`). Сайт — `src/app/(frontend)/`, адмінка `/admin` і API Payload —
  `src/app/(payload)/`, колекції — `src/collections/`, конфіг — `src/payload.config.ts`.
- Завдання лежать у `docs/tasks/` — виконувати по одному, починаючи з найменшого номера, що ще не виконаний
  (виконані переносяться в `docs/tasks/done/`).
- Дизайн-токени — лише в `src/app/(frontend)/globals.css` (`@theme`), опис і правила — `docs/design-system.md`. Нові кольори «на око» не додавати.
  Шрифти й радіуси — лише шкала (`text-xs`…`text-4xl`: 12–48 px; `rounded-xl`/`2xl`/`3xl`/`full`: 12/16/24/999),
  без `text-[Npx]`/`rounded-[Npx]`; перевіряє `npm run lint:design` (і CI).
  Адмінка Payload — дзеркало токенів `--mps-*` у `src/app/(payload)/custom.scss`, картинка для соцмереж —
  `COLORS` у `src/app/opengraph-image.tsx` і `COLORS` у `src/lib/email/passwordResetEmail.ts` (лист
  відновлення пароля; кнопка — coral-ink для контрасту); змінювати разом.
- Продакшн — Docker на одному VPS (`docker-compose.prod.yml`, Caddy); міграції застосовуються на
  старті, push — лише поза `NODE_ENV=production`. **Бойову БД ніколи не запускати в dev.** Деталі — `.claude/rules/deploy.md`.
- Гроші — тільки копійки (integer). Ціни замовлення перераховуються на сервері.
- Склад спільний на всі магазини: залишок — одне число на товар/фасування.
- UI і коментарі — українською, ідентифікатори — англійською.
- Секрети тільки в `.env` (не комітити). Не пушити без запиту.

## Як працювати (оркестратор)

- **Наступне завдання** → `/feature` (або `/feature next`); конкретне — `/feature docs/tasks/NN-….md`;
  **фіча чи фікс словами** → `/feature <опис>`. Цикл: гілка → план (чекати "ок") → реалізація
  з комітами → рев'ю (`reviewer`) → тести (`tester`) → браузер (`browser-checker`, якщо змінився UI) → документація (`docs-keeper`) → звіт
  з критеріями готовності. Завдання з закритими критеріями переноситься в `docs/tasks/done/`.
- **Чат claude.ai (проєкт PetMarket) код не змінює.** Там — обговорення, рішення й
  специфікації (`docs/tasks/NN-<slug>.md`); реалізація — лише через `/feature` у терміналі.
  Страховка, якщо зміна таки пройшла повз: `docs-keeper` рахує дельту від
  `docs/.docs-synced` (SHA, до якого документація актуальна), тож підхопить її в наступному
  циклі; щоб не чекати — `/sync-docs`. Дрібне питання чи однорядкова правка — без повного циклу.
- **Git:** одна задача — одна гілка від `main`, кілька комітів `feat:`/`fix:`/`chore:`…;
  у `main` не комітити — лише через PR на GitHub після рев'ю й тестів (мерж робить користувач). Деталі —
  `.claude/rules/git-workflow.md`.
- **Заборонено:** читати/змінювати `.env*` (крім шаблонів `.env.example`, `.env.production.example`); деструктивні команди
  (`rm -rf`, `git reset --hard`, `docker compose down -v`, `payload migrate:fresh`, DROP…).
  Це примусово тримає хук `.claude/hooks/guard.mjs`.
- Субагенти: `researcher` (дослідження, без правок), `reviewer` (рев'ю диффу проти
  інваріантів і критеріїв завдання), `tester` (tsc, lint, build, Vitest, перевірка API на
  `localhost:3000`; одноразові скрипти — у `qa/`, він у `.gitignore`), `browser-checker` (відкриває
  `localhost:3000` у браузері через Playwright MCP з `.mcp.json` на кількох ширинах, міряє верстку,
  читає консоль, робить скриншоти в `qa/screenshots/`; код не править), `docs-keeper` (оновлює
  `CLAUDE.md`, `README.md` і `.claude/rules/` під зміни — поточний стан, без історії). Код пише головна сесія.
- Інші команди: `/review-changes` — рев'ю гілки; `/sync-docs` — наздогнати документацію
  після змін поза `/feature`; `/update-context` — точково оновити документи за диффом.

## Де що описано

Тут — лише те, що потрібно в кожній сесії. Деталі модулів — у `.claude/rules/*.md`:
кожне правило має `paths:` і підвантажується само, щойно читаєш чи редагуєш файл, що під
нього підпадає. Питання про тему без відкритого коду → спершу прочитай відповідне правило.

| Тема | Де |
| :-- | :-- |
| Git-процес | `.claude/rules/git-workflow.md` (вантажиться завжди) |
| Ролі, доступи Payload; доступ лише після коду 2FA, публічне читання (`PUBLIC_READ_WITHOUT_TOTP`) | `.claude/rules/cms-access.md` |
| Персонал на сайті: «Вхід для персоналу», смужка персоналу, «Редагувати цю сторінку», «Переглянути» і «На сайт» в адмінці; брендовані сторінки входу в адмінку (логотип, `custom.scss`, дзеркало `--mps-*`); екрани 2FA (`StaffTotpViews`, «Вийти»), кнопка «Скинути 2FA» | `.claude/rules/staff-access.md` |
| Вхід персоналу й безпека: обов'язкова 2FA (TOTP, `payload-totp`, `src/plugins/staffTotp.ts`, скидання — `reset-2fa`, `staff:reset-2fa`), блокування й сесія (`Users.auth`), пароль ≥12 (`staffPassword`), ліміт за IP на вхід, відновлення й коди 2FA (`src/proxy.ts`), `csrf`/`cors`, GraphQL вимкнено, лист відновлення пароля й SMTP (`src/lib/email/`), перевірки на старті (`startupChecks`, `process.exit(1)`) | `.claude/rules/staff-auth-security.md` |
| Каталог: товари, категорії, slug, SKU, ціни, фасування | `.claude/rules/catalog.md` |
| Сторінки каталогу: маршрути, фільтри в URL, фасети, SEO, `SITE_URL`, зарезервовані slug | `.claude/rules/catalog-pages.md` |
| SEO сайту: вимикач індексації (`SITE_INDEXING`, `pageRobots`), `robots.txt`, `sitemap.xml`, Open Graph (`pageOpenGraph`, `/opengraph-image`), JSON-LD магазину (`Organization`, `PetStore`, `JsonLd`) | `.claude/rules/seo.md` |
| Пошук `/search?q=…`: нормалізація запиту, основи слів, умова `where`, точний артикул → товар, «нічого не знайшли», поле в шапці (`HeaderSearch`) | `.claude/rules/search.md` |
| Сторінка товару: маршрут, дані, view-модель, SEO, компоненти (`BuyBox`, `PackPicker`, `WeightInput`, вкладки, галерея), вага й ціна за кг/л | `.claude/rules/product-page.md` |
| Кошик у браузері (`localStorage`, `createLocalStore`), сторінка `/cart`, оновлення цін кошика з сервера, спільне «Очистити» (`ClearListButton`) | `.claude/rules/cart.md` |
| Обране: список у браузері (`mps-favorites-v1`), сторінка `/favorites`, картки з сервера (`getFavoriteCards`, без кешу), тост «Повернути», серце з лічильником у шапці (`FavoritesButton`) | `.claude/rules/favorites.md` |
| Склад: залишки, журнал `stockMovements` | `.claude/rules/inventory.md` |
| Замовлення, нумерація; створення замовлення з сайту (`placeOrder`, `createOrder`), ціни лише з сервера, схема запиту, захист від спаму (пастка, токен форми) | `.claude/rules/orders.md` |
| Оформлення на сайті: сторінка `/checkout`, подяка `/checkout/thanks`, шапка оформлення на телефоні (`CheckoutHeader`), сховище браузера (`mps-checkout-v1`, `mps-last-order`) | `.claude/rules/checkout.md` |
| Сповіщення про замовлення в Telegram-групу (`src/lib/notify/`, `TELEGRAM_*`), логи без персональних даних (`logSafe`) | `.claude/rules/orders-notify.md` |
| Спільні утиліти: телефон (`phone.ts`), ліміт запитів (`rateLimit`), IP клієнта (`clientIpFrom`, `TRUSTED_PROXY_HOPS`) | `.claude/rules/shared-lib.md` |
| Нова Пошта: клієнт API (`NP_API_KEY`), підказки міст і пунктів, кеш `np:*`, проксі `/np/*`, combobox, ручні поля при збої | `.claude/rules/nova-poshta.md` |
| Текстові сторінки (`/delivery`, `/about`, `/returns`, `/privacy`, `/terms`): колекція `pages`, дані продавця, `TextPage`, чернетки текстів для seed | `.claude/rules/text-pages.md` |
| Головна (і її мобільний порядок блоків, `ScrollStrip`), шапка й підвал: дані з Payload, view-моделі, кеш і ревалідація | `.claude/rules/home-and-cache.md` |
| Компонент картки товару (`ProductCard`): кнопки за `action`, клікабельна картка, фокус, пороги ціни; фото й заглушка без фото (`ProductImage`, іконка категорії першого рівня — `placeholderIcon`) | `.claude/rules/product-card.md` |
| Конфіг Payload, БД, міграції, seed, згенеровані файли | `.claude/rules/db-and-seed.md` |
| Деплой: образ Docker (standalone), `docker-compose.prod.yml`, Caddy, міграції на старті, `/healthz`, `MEDIA_DIR`, скрипти `deploy/`, бекапи й відновлення, CI і GHCR; інструкція для людини — `docs/deploy.md` | `.claude/rules/deploy.md` |
| Специфікації завдань | `docs/tasks/` (виконані — `docs/tasks/done/`) |
| **Дизайн-система**: кольори-токени, типографіка, компоненти, посилання на макети сторінок — **читати перед будь-якою зміною UI** | `docs/design-system.md` (нагадування — `.claude/rules/design-system.md`) |
| Скріншоти макетів, історія обговорення (копія з claude.ai) | `PetMarket-для-Claude/` |

Нова тема → нове правило з `paths:` (до ~200 рядків і 40 000 символів — довше обрізається),
рядок у цій таблиці; спільне для всього застосунку — сюди.

## Shell
- Для пошуку й читання використовуй інструменти Grep/Glob/Read, а не grep/cat/find у Bash.
- Для зміни файлів використовуй Edit, а не sed -i / xargs / перенаправлення в файл.
- Не з'єднуй команди через | та && без потреби: кожна частина перевіряється окремо.
- Без циклів `for`/`while`, `$(...)`, змінних (`$x`), `xargs`, `sleep`-опитувань і шляхів поза проєктом
  (напр. `AppData/Local/Temp`): на Windows Claude Code такі команди не може перевірити й завжди питає.
  Чекати dev-сервер — один виклик `curl -s http://localhost:3000/` (за потреби повтори його окремо);
  лог dev-сервера читай інструментом Read, а не `cat`/`grep`.
- Без префіксів змінних середовища перед командою (`MSYS_NO_PATHCONV=1 …`, `FOO=bar cmd`): Claude Code
  не може їх перевірити й питає дозволу. Потрібна змінна чи складний запуск — npm-скрипт.
- Лінтери в Docker — лише через npm-скрипти, не `docker run` напряму: shell-скрипти `deploy/**/*.sh` —
  `npm run lint:sh` (shellcheck), GitHub Actions `.github/workflows/*` — `npm run lint:gha` (actionlint).
- PowerShell — так само прості cmdlet-и: без script block `{...}`, `@{...}`, `$_`, `ForEach-Object`/`Where-Object`
  з блоками і без `|` між кількома cmdlet-ами. Напр. порт 3000 — окремо `Get-NetTCPConnection -LocalPort 3000 -State Listen`,
  потім окремо `Get-Process -Id <PID>`.

## Редагування файлів
- Змінюй файли тільки інструментами Edit / MultiEdit / Write.
- Не редагуй файли через Bash: ніяких `python - <<EOF`, `sed -i`, `cat > file`, `perl -pi`.
- Bash — лише для запуску команд (npm, git, tsc, тести), не для зміни коду.