---
paths:
  - "src/lib/novaPoshta/**"
  - "src/app/(frontend)/np/**"
  - "src/components/checkout/NovaPoshtaFields.tsx"
  - "src/components/checkout/Combobox.tsx"
  - "src/components/checkout/useNpSearch.ts"
  - "src/lib/combobox*.ts"
---

# Нова Пошта: пошук міст і пунктів

Підказки міста й відділення/поштомату на `/checkout`. Збереження в замовленні й перевірка пункту
при оформленні — `orders.md`. UI — `docs/design-system.md`.
Сторінка `/checkout` і сховище `mps-checkout-v1` — `checkout.md`; ліміт запитів і IP клієнта — `shared-lib.md`.

## Клієнт API ← `src/lib/novaPoshta/client.ts`

- `callNovaPoshta(modelName, calledMethod, methodProperties)` — POST `{ apiKey, modelName,
  calledMethod, methodProperties }` на `NP_API_URL` (порожньо — `https://api.novaposhta.ua/v2.0/json/`),
  `cache: "no-store"`, таймаут `NP_TIMEOUT_MS` = 5000.
- Ключ — лише `process.env.NP_API_KEY` на сервері (без `NEXT_PUBLIC_`); модуль імпортують лише
  Route Handlers і server action. Порожній ключ — довідникові методи НП працюють, але з обмеженням частоти.
- Будь-яка невдача → `NovaPoshtaError` з `reason`: `network` | `timeout` | `http` | `api`
  (`success: false`, тексти `errors` НП) | `format` (конверт не пройшов zod). Ключа в тексті нема.
- `totalCountOf(info)` — `info.totalCount` відповіді `getWarehouses` або `null`.

## Запит ← `src/lib/novaPoshta/query.ts`

- `npQuery(raw)` — що йде в НП: нижній регістр, без лапок, апострофи → `'`, шум (крім літер, цифр,
  пробілу, `'.,№-`) → пробіл, один пробіл, до `NP_QUERY_MAX` = 50; у словах з кирилицею латинські
  двійники (`LATIN_LOOKALIKES`, напр. `i` → `і`) → кирилиця — НП відкидає латинську «i» як
  «invalid characters». Слова без кирилиці («ATB») не чіпаються.
- `npCacheKey(raw)` — ключ кешу, жорсткіший: як `npQuery` + `ї`→`і`, `є`→`е`, `ґ`→`г`, без `'.,`.
  У НП його не шлемо: «киів» там не знаходить Київ.
- `NP_CITY_QUERY_MIN` = 2; `NP_REF_PATTERN` — GUID 8-4-4-4-12 без перевірки варіанта (у НП є GUID-и не за RFC).

## Розбір відповідей ← `cities.ts`, `warehouses.ts`

- `citiesFromSettlements` (`Address.searchSettlements`, `CITY_SEARCH_LIMIT` = 20): `City` з
  `ref` = `DeliveryCity` (саме він потрібен для `getWarehouses`), `name`, `area`, `region?`, `type`.
  Пункти з `Warehouses <= 0`, зіпсовані записи й повтори `DeliveryCity` відкидаються.
- Вид пункту `WarehouseKind`: `branch` | `postomat`. `kindOfType` — за назвою типу з
  `getWarehouseTypes`: містить «поштомат» → `postomat`, решта (поштове, вантажне, з обмеженнями) —
  `branch`. GUID-и типів не зашиті. Тип, якого нема в довіднику, — `branch`.
- `warehousesFrom` — лише придатні для вибору: `WarehouseStatus` `Working` (або нема) і
  `DenyToSelect` ≠ `"1"`. Поштомати «лише для мешканців» лишаються. `shortAddress` — частина
  `Description` після `": "`, інакше `ShortAddress` без префікса міста; `maxWeightKg` —
  `PlaceMaxWeightAllowed`, інакше `TotalMaxWeightAllowed` («0» — без обмеження).
- `WarehouseWithCity` (+ `cityRef`, `cityName`) — для сервера; браузеру — `withoutCity`.
- `mergeWarehouses(lists, query)` — без повторів `ref`; для цифрового запиту спершу точний номер,
  потім номери, що з нього починаються, далі решта; усередині — за номером; до `WAREHOUSE_SEARCH_LIMIT` = 50.
- `warehouseLabel(kind, number)` — «відділення №12» / «поштомат №1046»; `warehouseLabelFrom(kind,
  description)` — те саме з `№N` у назві НП або `null`.
- Тести — на реальних відповідях НП у `src/lib/novaPoshta/__fixtures__/` (зняті 2026-12-02).

## Сервіс і кеш ← `src/lib/novaPoshta/service.ts`

- Кеш — через `cached(..., [TAGS.novaPoshta], key, { revalidateSeconds })` (`home-and-cache.md`).
  Ключі й строки: `np:types` — 7 діб; `np:cities:<npCacheKey>` — 24 год;
  `np:warehouses:<cityRef>:<kind>:<npCacheKey>` — 12 год.
- **Кешуються лише повні непорожні результати.** Порожній чи частковий результат кидається як
  `Uncached` і віддається без запису; помилка НП не кешується. Інакше бот заповнив би кеш сміттям,
  а тимчасовий збій «застряг» би на добу.
- Gotcha `unstable_cache`: після строку запис віддається застарілим, поки фонове оновлення не
  вдасться, — результат, що став порожнім, живе до наступної непорожньої відповіді.
- `getWarehouseTypes` порожній → `NovaPoshtaError("format")`: без довідника не відрізнити поштомат.
- `searchCities(raw)` — запит коротший за 2 символи після `npQuery` → `[]` без звернення до НП.
- `searchWarehouses(cityRef, kind, raw)` → `{ items, total, partial }`: на кожен тип виду —
  паралельний `getWarehouses` (`TypeOfWarehouseRef`, `FindByString` якщо є запит, `Limit` 50);
  запит з 1–6 цифр — ще й точний `getWarehouses` за `WarehouseId` (його помилка ігнорується), щоб
  свій номер знаходився, навіть коли великі запити НП не встигає віддати.
  - Упала частина типів і є результати → `partial: true`, без кешу; упали всі або решта порожня → помилка (503).
  - `total`: без запиту — сума `totalCount` типів (скільки пунктів виду в місті); з запитом —
    `items.length` (`totalCount` НП з `FindByString` неточний).
- `findWarehouse(ref)` — пункт за `Ref` з містом, **без кешу** (закешоване «знайдено» пережило б
  закриття пункту); `null`, якщо НП не віддала саме цей `Ref` або пункт недоступний для вибору.

## Проксі `/np/*` ← `src/app/(frontend)/np/`

- `GET /np/cities?q=` → `{ items: City[] }`; `GET /np/warehouses?cityRef=&kind=branch|postomat&q=`
  → `{ items, total, partial }`. Спільна обробка — `npProxy.ts`: ліміт → параметри → пошук.
- Параметри ← `params.ts`: `q` — після `npQuery` не коротший за мінімум (місто — 2), сирий до 50
  символів після `trim`; `cityRef` — `NP_REF_PATTERN`, у нижній регістр. Інакше 400 `bad_request`.
- Ліміт — `createMemoryRateLimiter` 60 запитів / хв з IP на обидва ендпоінти разом (IP —
  `clientIpFrom` + `TRUSTED_PROXY_HOPS`, `shared-lib.md`) → 429 `rate_limited` з `Retry-After`.
- Помилка НП → 503 `np_unavailable`; у лог — лише `reason` і повідомлення `NovaPoshtaError`.
- 400/429/503 — `Cache-Control: no-store`; 200 — `public, max-age=300`.
- `np` — у `RESERVED_TOP_LEVEL_SLUGS` (`catalog-pages.md`).

## Браузер ← `browser.ts`, `useNpSearch.ts`

- `fetchNp` → `NpResult`: `ok` | `unavailable` (503 або мережа) | `error` (інший статус, зіпсований JSON).
  Скасування (`AbortController`) кидається далі.
- `useNpSearch(url, { delayMs = 300, onUnavailable, scope })`: debounce, скасування застарілого,
  результат прив'язаний до URL. `unavailable` — один повтор через `RETRY_DELAY_MS` = 1500, лише потім
  `onUnavailable`. Під час завантаження — попередня успішна відповідь (`last`), але лише в тому самому
  `scope` (місто + вид): пункти старого міста не показуються під новим.

## Поля форми ← `src/components/checkout/NovaPoshtaFields.tsx`

- Місто (`Combobox`) → перемикач «Відділення / Поштомат» (радіо-пігулки, `fieldset` вимкнений без
  міста) → пункт (`Combobox`). У форму йдуть `npCity`/`npWarehouse` (назви), `npCityRef`/
  `npWarehouseRef`, `npWarehouseKind`.
- Порожнє поле міста — `popularCities` (`src/config/checkout.ts`, Запоріжжя першим, Ref-и звірені
  з НП) з підписом «Популярні міста». Тексти — `novaPoshtaTexts`.
- Скидання: новий текст міста після вибору — скидає місто й пункт; інше місто чи інший вид —
  скидає пункт; новий текст пункту після вибору — скидає пункт.
- Пункти без введення: запит «усі пункти виду» йде одразу (`delayMs: 0`); список показується, якщо
  результат повний і `total` ≤ `SHOW_ALL_MAX` = 15, інакше підказка «у місті N пунктів».
  `partial` → підказка уточнити номер чи вулицю. Поштомат з `maxWeightKg` — підказка «до N кг».
- Текст введено, але не вибрано зі списку — помилка «Оберіть … зі списку».
- **Фолбек:** будь-який запит `unavailable` (після повтору) → повідомлення й ручні `TextField`
  `npCity`/`npWarehouse` з уже вибраним чи введеним; Ref-и й вид очищаються. Оформлення працює й так.
- Початковий стан — `initial` з `mps-checkout-v1` (`checkout.md`); `onSelectionChange` віддає
  `{ city, kind, warehouse }` для збереження після оформлення (ручні поля — `null`).

## Combobox ← `src/components/checkout/Combobox.tsx`, `src/lib/combobox.ts`

- WAI-ARIA 1.2 «list autocomplete with manual selection»: фокус у полі, активний варіант —
  `aria-activedescendant`; ↓/↑ — по колу, Enter — вибрати (не відправляє форму), Esc — закрити,
  Tab — далі без вибору. Стан — чиста функція `comboboxReducer` (тест `combobox.test.ts`).
- Нові варіанти — підсвітка скидається; вибір — на `mousedown` (до втрати фокусу); список завжди в
  DOM (`hidden`), кількість варіантів чи повідомлення — у `role="status"`.
- `name` дає `id` поля (`fieldId`) — фокус на першу помилку працює так само, як для `TextField`.
