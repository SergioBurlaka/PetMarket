# My Pets Shop

Інтернет-магазин зоотоварів (3 магазини, Запоріжжя): сайт і адмінка для менеджерів в одному
Next.js-застосунку.

## Стек

| Що | Версія |
| :-- | :-- |
| Node.js | `^22.23.5 \|\| ^24.22.3` (`engines` у `package.json`) |
| Next.js (App Router) | 16.5.1 |
| React | 19.3.1 |
| Payload CMS | 3.96.0 (адмінка й API всередині Next) |
| payload-totp (обов'язковий 2FA персоналу) | 3.0.7 |
| PostgreSQL | 17 (`docker-compose.yml`) |
| Tailwind CSS | 4 |
| TypeScript, Vitest | 5, 5 |
| zod (валідація оформлення) | 4.6.7 |
| Продакшн | Docker (`Dockerfile`, `docker-compose.prod.yml`), Caddy 2, образ у GHCR |

Сайт — `src/app/(frontend)/`, адмінка й API Payload — `src/app/(payload)/`,
конфіг Payload — `src/payload.config.ts`. Розгортання на VPS — `docs/deploy.md`.

## Запуск локально

```bash
npm install
npm run db:up          # PostgreSQL 17 (хост-порт 5434) і Mailpit у Docker
cp .env.example .env   # заповнити PAYLOAD_SECRET і SEED_ADMIN_* (пароль ≥ 12 символів)
npm run dev            # http://localhost:3000, адмінка — /admin
npm run seed           # тестові дані + адміністратор
```

- БД слухає на **5434** (5432/5433 на машині розробника зайняті іншими проєктами);
  `DATABASE_URI` у `.env.example` уже вказує на неї.
- `npm run seed` ідемпотентний: повторний запуск оновлює наявні записи, а не дублює. Текстові
  сторінки (з `docs/content/pages-draft.md`) створює лише відсутні — відредаговані в адмінці не перезаписує.
  Адміністратора створює з `SEED_ADMIN_EMAIL` / `SEED_ADMIN_PASSWORD`; пароль наявного не змінює.
  Паролі `SEED_*_PASSWORD` — щонайменше 12 символів, інакше seed падає (як і пароль персоналу в адмінці).
  Тестового менеджера — з `SEED_MANAGER_EMAIL` / `SEED_MANAGER_PASSWORD` (необов'язково: обидві
  або жодної; email — не адмінський); наявному менеджеру роль і пароль не змінює.
- Без seed адмінка на порожній БД пропонує створити першого користувача — він стає адміністратором.
- Вхід в адмінку — пароль, потім код із застосунку-автентифікатора (2FA обов'язкова для всього
  персоналу, і в dev теж). Першого разу — екран налаштування з QR-кодом (`docs/staff-2fa.md`).
- `SITE_URL` — публічна адреса сайту (без `/` у кінці) для canonical і JSON-LD; серверна,
  читається в рантаймі, тож на build не потрібна. Не задано — `http://localhost:3000`. Від неї ж —
  посилання в листі відновлення пароля і `csrf`/`cors` адмінки. У продакшені застосунок не стартує,
  якщо `SITE_URL` не на `https://` або `PAYLOAD_SECRET` коротший за 32 символи (`src/lib/startupChecks.ts`);
  `ALLOW_INSECURE_SITE_URL=1` — лише для перевірки прод-стеку на своєму комп'ютері.
- `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASS`, `MAIL_FROM` — пошта для відновлення
  пароля персоналу («Забули пароль?» в адмінці). `SMTP_HOST` порожній — листи не надсилаються (у
  продакшені — попередження на старті); заданий без `MAIL_FROM` — помилка. У dev — Mailpit з
  `docker-compose.yml`: `SMTP_HOST=localhost`, `SMTP_PORT=1025`, листи видно на http://localhost:8025.
- `SITE_INDEXING` — `on` вмикає індексацію пошуковиками (регістр і пробіли по краях не важать).
  Будь-яке інше значення чи порожньо — сайт закритий: `robots.txt` віддає `Disallow: /`, усі сторінки
  мають `noindex, nofollow`. Вмикати лише на бойовому домені. Читається в рантаймі.
- `GOOGLE_SITE_VERIFICATION` — код підтвердження Google Search Console (`metadata.verification.google`);
  порожньо — мета-тегу нема.
- `TRUSTED_PROXY_HOPS` — скільки проксі (nginx, балансувальник хостингу) стоїть перед
  застосунком; за ним береться IP з `X-Forwarded-For` для лімітів (оформлення, вхід персоналу). Не задано — 1,
  `0` — без проксі. Має відповідати деплою, інакше ліміт обходиться підміною заголовка.
  У продакшені його (і `MEDIA_DIR`) задає `docker-compose.prod.yml`: `1` — перед застосунком лише Caddy.
- `MEDIA_DIR` — тека завантажених фото (колекція `media`); порожньо — `media/` у корені проєкту.
- Змінні продакшену — шаблон `.env.production.example` (на сервері — `.env.production`).
- `NP_API_KEY` — ключ API Нової Пошти для підказок міст і відділень на `/checkout` (лише на
  сервері, браузер ходить через проксі `/np/*`). Видає власник бізнес-кабінету НП:
  Налаштування → Безпека → «Створити ключ». Без ключа довідникові методи НП працюють, але з
  обмеженням частоти. НП недоступна — форма оформлення переходить на ручні поля міста й відділення.
- `NP_API_URL` — адреса API НП; порожньо — `https://api.novaposhta.ua/v2.0/json/` (інша — лише
  щоб перевірити поведінку при збої).
- `TELEGRAM_BOT_TOKEN`, `TELEGRAM_CHAT_ID` — сповіщення про нові замовлення з сайту в
  Telegram-групу магазину (лише на сервері). Не задано хоч одну — сповіщення вимкнені
  (одне попередження в лозі), оформлення працює. Налаштування: бот від @BotFather (`/newbot`) →
  токен у `.env` → додати бота в групу → написати в групу будь-що → `npm run telegram:chat-id`
  друкує id чатів; id групи (від'ємний, `-100…`) — у `TELEGRAM_CHAT_ID`. Результат надсилання
  видно в замовленні в адмінці (група «Сповіщення»).

## Сторінки сайту

| Адреса | Що |
| :-- | :-- |
| `/` | головна |
| `/catalog` | усі товари з фільтрами |
| `/catalog/<категорія>/<підкатегорія>` | категорія за повним шляхом slug, з товарами підкатегорій |
| `/<тварина>` (`/dog`, `/cat`…) | товари для тварини |
| `/product/<slug>` | сторінка товару; `?pack=<sku>` — обране фасування |
| `/cart` | кошик |
| `/favorites` | обране (список зберігається в браузері) |
| `/checkout` | оформлення замовлення (без реєстрації й онлайн-оплати) |
| `/checkout/thanks` | подяка після оформлення |
| `/delivery`, `/about`, `/returns`, `/privacy`, `/terms` | текстові сторінки: доставка й оплата, про нас, повернення, політика конфіденційності, публічна оферта (тексти — адмінка → Сайт → Сторінки) |
| `/admin` | адмінка Payload (посилання «Вхід для персоналу» в підвалі) |
| `/healthz` | перевірка стану для Docker і `deploy.sh`: `{ "ok": true }` або 503, якщо БД не відповідає |

Фільтри каталогу — у query: `animal`, `brand` (повторювані), `unit=piece|kg`,
`price_from`/`price_to` (гривні), `in_stock=1`, `badge=promo|new|hit`,
`sort=popular|price_asc|price_desc|new`, `page`. Напр. `/catalog/food?brand=optimeal&in_stock=1&sort=price_asc`.

Кошик і обране зберігаються в браузері (`localStorage`: `mps-cart-v1`, `mps-favorites-v1`;
контакти й вибір Нової Пошти останнього оформлення — `mps-checkout-v1`).
Замовлення з сайту потрапляють у колекцію `orders` (джерело «Сайт»), ціни перераховує сервер;
про кожне нове менеджери отримують повідомлення в Telegram-групі (якщо задано `TELEGRAM_*`).

Залогінений персонал (`admin`, `manager`) бачить на сайті смужку над шапкою: роль, «Редагувати
цю сторінку», кількість нових замовлень, «Адмінка», «Вийти». В адмінці «Переглянути» в товарі,
категорії, тварині й текстовій сторінці відкриває їхню сторінку на сайті.

## Скрипти

| Команда | Що робить |
| :-- | :-- |
| `npm run dev` / `build` / `start` | Next.js |
| `npm run lint` | ESLint |
| `npm run lint:design` | шрифти й радіуси в `src/` — лише токени шкали (`docs/design-system.md`, «Шкала») |
| `npm run lint:sh` | shellcheck для `deploy/**/*.sh` (у Docker) |
| `npm run lint:gha` | actionlint для `.github/workflows/*` (у Docker) |
| `npm test` / `npm run test:watch` | Vitest |
| `npm run db:up` | підняти PostgreSQL і Mailpit (`docker compose up -d`) |
| `npm run audit:prod` | `npm audit` продакшн-залежностей: падає на high/critical без винятку в `scripts/audit-allowlist.json` (крок CI) |
| `npm run seed` | тестові дані (`src/seed/`) |
| `npm run generate:types` | перегенерувати `src/payload-types.ts` після зміни колекцій |
| `npm run generate:importmap` | перегенерувати `src/app/(payload)/admin/importMap.js` після зміни admin-компонентів |
| `npm run migrate` | застосувати міграції з `src/migrations/` вручну (у продакшені — самі на старті) |
| `npm run migrate:create -- <назва>` | створити міграцію з поточної схеми |
| `npm run telegram:chat-id` | показати id чатів, де бот бачив повідомлення (для `TELEGRAM_CHAT_ID`) |
| `npm run staff:reset-2fa -- <email>` | скинути 2FA працівника в БД з `DATABASE_URI` (наступний вхід — налаштування заново; на сервері — `docs/deploy.md`) |

## База даних і міграції

- У dev Payload синхронізує схему автоматично (push) — міграції не потрібні.
- Для продакшену схема — лише через закомічені міграції в `src/migrations/`:
  змінив колекції → `npm run migrate:create -- <назва>` → закомітити. На сервері вручну нічого
  не запускається: з `NODE_ENV=production` push вимкнено, а невиконані міграції застосовуються
  на старті застосунку.
- **Бойову БД ніколи не підключати до `npm run dev`:** push лишає в ній позначку, і міграції на
  старті контейнера чекатимуть підтвердження — застосунок не запуститься.

## Build

`npm run build` не потребує БД: жодна сторінка не читає Payload під час збирання.
Layout сайту (шапка й підвал), головна, каталог, сторінка товару, текстові сторінки, оформлення й подяка читають Payload на запиті
(`await connection()` — динамічний рендер); нові сторінки з даними Payload теж мають бути динамічними, а не статичними — інакше build почне вимагати БД.
CI (`.github/workflows/ci.yml`: `audit:prod`, `tsc`, `lint`, `lint:design`, `test`, `build` на кожен PR) і збірка образу Docker
працюють без БД — із заглушками `PAYLOAD_SECRET` і `DATABASE_URI`.

## Кеш і ревалідація

- Дані сайту з Payload кешуються лише через `src/lib/cache.ts` (`cached` / `invalidate`,
  теги `TAGS` — по одному на колекцію; довідники Нової Пошти — тег `nova-poshta` зі своїми
  строками 12 год – 7 діб). Хуки Payload (`src/hooks/revalidate.ts`) скидають
  теги після змін в адмінці — зміни видно без деплою. Страхувальний строк кешу — 1 година.
- `npm run seed` кеш не скидає (`context: DISABLE_REVALIDATE`), як і зміни в БД повз
  Payload API: якщо сервер запущений, сайт оновиться за годину або після збереження
  відповідного запису в адмінці.
- **Технічний борг:** перехід на "use cache" + cacheTag, коли Payload офіційно підтримає
  cacheComponents, змінюється лише `src/lib/cache.ts`.

## Перед запуском

- Тексти сторінок без [ЗАПОВНИТИ]/[УТОЧНИТИ]: адмінка → Сайт → Сторінки (seed бере їх з
  чернеток `docs/content/pages-draft.md`; юридичні тексти має переглянути власник або юрист).
- Дані продавця заповнені: адмінка → Сайт → Налаштування сайту → «Продавець» (найменування,
  РНОКПП, адреса, email). Порожні поля на сайті не показуються.
- Змінні бойового сервера: `SITE_URL=https://…` (адреса домену без `/` у кінці) і `SITE_INDEXING=on`.
  Без `SITE_INDEXING=on` пошуковики сайт не індексують.

### Перевірити продакшен-збірку локально

Змінні `SITE_INDEXING` і `SITE_URL` читаються під час роботи сервера, а не під час `build`, — це й
перевіряємо: одна збірка, два запуски з різними змінними. PowerShell:

1. Зупинити `npm run dev` (порт 3000), БД запущена (`npm run db:up`).
2. `npm run build`, потім `npm run start`.
3. Індексація вимкнена (у `.env` нема `SITE_INDEXING`):
   - `curl.exe http://localhost:3000/robots.txt` — `Disallow: /`, рядка `Sitemap:` нема;
   - у браузері на будь-якій сторінці «Переглянути код» (Ctrl+U) — `<meta name="robots" content="noindex, nofollow">`.
4. Зупинити сервер, у `.env` дописати `SITE_INDEXING=on`, знову `npm run start` (**без** `build`):
   - `robots.txt` — `Disallow: /admin`, `/np/` і `Sitemap: http://localhost:3000/sitemap.xml`;
   - на головній, товарі й категорії мета-тегу `robots` нема; на `/cart`, `/search?q=корм` і каталозі
     з фільтром (`/catalog?in_stock=1`) — `noindex, follow`;
   - `http://localhost:3000/sitemap.xml` відкривається як XML, адреси починаються з `SITE_URL`.
5. Прибрати `SITE_INDEXING=on` з `.env` — локальна копія знову закрита.

### Перевірити образ Docker локально

Той самий стек, що на сервері (`docker-compose.prod.yml`: застосунок, Postgres, Caddy, бекапи), плюс
override `docker-compose.local.yml` з портами лише на `127.0.0.1`: застосунок — **3100**, Postgres — **5435**.
Сервер розгортається за `docs/deploy.md`; `docker-compose.local.yml` там не використовується.
Порти 80 і 443 на комп'ютері мають бути вільні (їх займає Caddy).

1. Зібрати образ (з кореня репо, потрібна мережа — шрифт на build):
   `docker build -t petmarket:local .`
2. Створити тестовий env-файл, напр. `.env.docker-test` (у `.gitignore`, як усі `.env*`), — **не**
   `.env.production` і не з бойовими ключами; значення-заглушки:

   ```env
   SITE_DOMAIN=localhost
   APP_IMAGE=petmarket
   APP_TAG=local
   # compose читає змінні застосунку з цього ж файлу (інакше шукає .env.production)
   ENV_FILE=.env.docker-test
   POSTGRES_USER=petmarket
   POSTGRES_PASSWORD=localtest123
   POSTGRES_DB=petmarket
   DATABASE_URI=postgres://petmarket:localtest123@postgres:5432/petmarket
   # Щонайменше 32 символи — інакше застосунок не стартує (src/lib/startupChecks.ts)
   PAYLOAD_SECRET=localtestsecret0123456789abcdef0123
   SITE_URL=https://localhost
   ```

   Решта змінних (`SITE_INDEXING`, `NP_API_KEY`, `TELEGRAM_*`, `OFFSITE_*`) — порожні: сайт закритий
   від пошуку, Нова Пошта з обмеженням частоти, без сповіщень і без копій бекапів поза машину.
3. Запустити:
   `docker compose -f docker-compose.prod.yml -f docker-compose.local.yml --env-file .env.docker-test up -d`.
   На чистій БД застосунок на старті застосовує міграції — видно в логах (та сама команда з `logs app`
   замість `up -d`: «Migrating … Migrated»).
4. Перевірити:
   - `curl.exe -k https://localhost/healthz` → `{"ok":true}` (з `SITE_DOMAIN=localhost` Caddy видає
     самопідписаний сертифікат — звідси `-k`; браузер попередить про нього);
   - адмінка — **`https://localhost/admin`** (через Caddy; на порожній БД пропонує створити першого
     користувача). Саме на адресі з `SITE_URL`: захист адмінки (`csrf`) приймає сесію лише із запитів з
     цієї адреси, тож на `http://127.0.0.1:3100/admin` сторінки відкриються, але збереження не пройде;
   - сайт без Caddy — `http://127.0.0.1:3100` (читання сторінок і оформлення замовлення працюють).
5. Демо-дані (необов'язково), коли застосунок уже стартував: `npm run seed` з комп'ютера на тестову БД
   **лише з `NODE_ENV=production`** — інакше push позначить БД і міграції на наступному старті
   контейнера чекатимуть підтвердження. PowerShell, в окремому вікні терміналу (змінні діють до його закриття):

   ```powershell
   $env:NODE_ENV = "production"
   $env:DATABASE_URI = "postgres://petmarket:localtest123@127.0.0.1:5435/petmarket"
   npm run seed
   ```

6. Зупинити: та сама команда з `down` замість `up -d`. Дані лишаються у volumes `petmarket-prod_*`
   (окремо від dev-БД `petmarket`) до наступного запуску.

**Бекапи:** сервіси `db-backup` і `media-backup` пишуть у volume `backups` на тій самій машині. Якщо
`OFFSITE_REMOTE` порожній, копії поза сервер нема — загибель сервера забере бекапи разом із сайтом.
На бойовому сервері задати `OFFSITE_REMOTE` і ключі сховища (`docs/deploy.md`, крок 6).

## Технічний борг

- **Ліміт запитів у пам'яті.** Оформлення (5 спроб / 10 хв з IP), перевірка цін кошика
  (60 / хв), підказки Нової Пошти `/np/*` (60 / хв на обидва ендпоінти), вхід персоналу
  (10 / 15 хв), відновлення пароля (5 / год) і коди 2FA (10 / 15 хв) рахуються в пам'яті процесу.
  Продакшн — один контейнер застосунку на VPS, тож ліміт у пам'яті достатній. Борг актуальний лише
  з кількома інстансами (кілька контейнерів, serverless) — там ліміт у пам'яті майже не працює, і
  треба замінити реалізацію (`RateLimiter` у `src/lib/rateLimit.ts` — таблиця в Postgres або Redis).
- `TRUSTED_PROXY_HOPS` має відповідати кількості проксі на деплої — інакше ліміт обходиться.
- **Секрет 2FA персоналу не шифрований** (`users.totp_secret`, плагін `payload-totp`). Через API й
  адмінку його не прочитати, але хто отримав дамп БД чи бекап — отримав і секрети 2FA (паролі там
  захешовані). Тому бекапи — лише на сервері й у закритому сховищі (`docs/deploy.md`). Можливе
  покращення — шифрувати секрет AES-GCM ключем зі змінної середовища (хуки поля або власна
  стратегія) — `docs/security.md`.
- **Вразливості у вкладених залежностях Payload.** CI запускає `npm run audit:prod`
  (`scripts/audit-check.mjs`): `npm audit --omit=dev`, падає на high і critical. Зараз:
  - `dompurify` — `overrides` у `package.json` на **3.5.1** (той самий major). Advisory
    [GHSA-qm7q-q8h9-jg8q](https://github.com/advisories/GHSA-qm7q-q8h9-jg8q) і
    [GHSA-hrxw-jjj6-2g2j](https://github.com/advisories/GHSA-hrxw-jjj6-2g2j); `monaco-editor` 0.58
    (редактор коду в адмінці, через `@payloadcms/ui`) жорстко фіксує 3.4.17. **Прибрати override**, коли
    Payload оновить `monaco-editor` до версії з виправленим `dompurify` — Dependabot покаже це оновленням
    `@payloadcms/*`; після зняття `npm run audit:prod` має лишатися зеленим.
  - `happy-dom` — **виняток** у `scripts/audit-allowlist.json` (дата перегляду `reviewBy`; після неї CI
    знову червоний). Advisory [GHSA-834v-8h66-3h79](https://github.com/advisories/GHSA-834v-8h66-3h79) і
    [GHSA-c8p4-j97h-3vg8](https://github.com/advisories/GHSA-c8p4-j97h-3vg8); `@lexical/headless` (через
    `@payloadcms/richtext-lexical`) вимагає `^20`, виправлено лише в 21.0.4 — override через major не
    робимо. Пакет працює лише на сервері при конвертації в Lexical, чужого HTML ми туди не подаємо.
    **Прибрати виняток**, коли Payload оновить залежність.

## Тести

`npm test` — Vitest; `vitest.config.ts` повторює аліас `@/*` → `src/*` з `tsconfig.json` і не
заходить у `.next/` (після `build` там копія `src/` з тестами).
