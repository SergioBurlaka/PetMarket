---
paths:
  - "src/lib/favorites/**"
  - "src/app/(frontend)/favorites/**"
  - "src/components/favorites/**"
  - "src/components/FavoriteButton.tsx"
  - "src/components/FavoritesButton.tsx"
  - "src/lib/queries/favorites*.ts"
  - "src/config/favorites*.ts"
---

# Обране

Сховище браузера (`createLocalStore`, ключ `mps-favorites-v1`) — `cart.md`. Картка товару —
`product-card.md`. Ліміт запитів і IP — `shared-lib.md`. UI — `docs/design-system.md`.

## Список у браузері ← `src/lib/favorites/favorites.ts` (логіка), `src/lib/favorites/store.ts` (стан)

- Масив id товарів (рядки), без дублікатів, не більше `MAX_FAVORITES` = 200. Порядок у сховищі —
  від найстарішого до найновішого: `toggleFavorite` дописує в кінець, понад 200 випадає найстаріше.
  Сторінка «Обране» показує навпаки — найновіші першими.
- `parseFavorites` — лише непорожні рядки, без дублікатів, останні 200; пошкоджений JSON — порожньо.
- `insertFavoriteAt(ids, id, index)` — «Повернути»: товар стає на колишнє місце; уже є в списку
  (повернули в іншій вкладці) — без змін; `index` поза межами — у кінець.
- `reconcileFavorites(ids, foundIds)` → `{ keep, removed }`, обидва найновіші першими: `keep` —
  знайдені сервером, `removed` — видалені чи зняті з публікації.
- `favoritesBadge(count)` — текст лічильника в шапці: 0 → `null` (лічильника нема), понад 99 → «99+».
- `parseFavoriteIds(input)` — вхід server action (з браузера, будь-що): не масив → `null`; лишає рядки
  `^[1-9]\d{0,9}$` не більші за `MAX_PRODUCT_ID` = 2 147 483 647 (id у Postgres — integer: більше
  число запит `id in (…)` не прийме взагалі), без дублікатів, понад 200 — 200 останніх (найновіших).
- Стор: `useFavorites()` (увесь список; до гідратації — порожній, як на сервері), `useFavorite(id)` →
  `[isFav, toggle]`, `removeFavorites(ids)`, `clearFavorites()`, `restoreFavorite(id, index)`
  (через `insertFavoriteAt`), `favoriteIndex(id)` (позиція в сховищі, нема — `-1`). Зміна в іншій
  вкладці приходить подією `storage` — сторінка й лічильник оновлюються.

## Картки з сервера ← `src/app/(frontend)/favorites/actions.ts`, `src/lib/queries/favorites.ts`

- Server action `getFavoriteCards(input)`: браузер шле лише id, усе інше — з бази. `parseFavoriteIds`
  → ліміт 60 запитів / хв з IP (`createMemoryRateLimiter`, IP — `clientIpFrom`) → `findFavoriteCards`
  → `reconcileFavorites`. Відповідь `{ cards, missing }`: `cards` — `ProductCardView[]` найновіші
  першими, `missing` — id, яких більше нема в продажу. Зіпсований запит чи ліміт → `null`: сторінка
  показує помилку, а список у браузері **не чіпає** (інакше збій прибрав би з обраного все).
- `findFavoriteCards(ids)` — `products` з `favoritesWhere(ids)` (`src/lib/queries/filters.ts`:
  `PUBLISHED` і `id in ids`), `pagination: false`, ті самі `PRODUCT_CARD_SELECT` /
  `PRODUCT_CARD_POPULATE` і `toProductCard`, що в каталозі, `AS_VISITOR`. Дерево категорій для
  іконки заглушки — `getCategoryTree()` (кеш) паралельно, тож запит до БД один. Порожній список — без запиту.
- **Без кешу — рішення користувача, не «оптимізувати» через `cached()`:** список id у кожного
  покупця свій, кеш кожної комбінації роздувався б без меж (як ціна в каталозі); запит один
  (`id in […]`, до 200) і легкий. Тож знятий з публікації товар зникає з «Обраного» одразу, без
  очікування скидання кешу.

## Сторінка `/favorites` ← `src/app/(frontend)/favorites/page.tsx`, `src/components/favorites/`

- Сервер не читає Payload; `robots` — `pageRobots({ index: false, follow: true })`, свій `openGraph`
  (`seo.md`). Крихти «Головна → Обране». Тексти — `favoritesTexts` і `removedNotice(count)`
  (`src/config/favorites.ts`; «1 товар більше не продається, ми прибрали його зі списку»).
- `useFavoriteCards(ids, active)` питає сервер **лише про id, про які ще не питав** (як
  `useCartQuote`): прибирання серцем, «Повернути» чи очищення запиту не повторюють. Віддає `status`
  (`loading` | `ready` | `error`), `cards` (Map id → картка), `removedCount`, `dismissRemoved`, `retry`
  («Спробувати ще раз» перезапускає той самий запит).
- Зниклі — `missing` з відповіді плюс id, які відкинув `parseFavoriteIds`, — прибираються зі сховища
  (`removeFavorites`) **окремим ефектом**, коли вони вже позначені запитаними: зміна сховища рендерить
  синхронно, і рендер зі старим набором побачив би «нові» id та повторив запит. Покупець бачить плашку
  `removedNotice` (`role="status"` є в DOM завжди) з «×»; після «×» фокус на H1.
- `FavoritesView`: до гідратації — 4 заглушки-квадрати (`SKELETON_COUNT`), а не «Тут поки порожньо»
  (серверний знімок порожній); поки картки вантажаться — заглушка на місці кожної. H1 «Обране» +
  `productsCount`, «Очистити список» (`ClearListButton` `variant="outline"`, `favoritesTexts.clear`;
  компонент — `cart.md`), примітка «Обране зберігається в цьому браузері…». Сітка як у каталозі
  (`grid-cols-2` → `md:grid-cols-3` → `xl:grid-cols-4`), `ProductCard` з `toneAt(i)`. Порожньо —
  «Тут поки порожньо» з кнопкою «Перейти в каталог» (`/catalog`); після очищення фокус на її заголовок.
- Прибрати серцем на картці → `FavoriteButton` (`onRemoved(productId, index)`, `index` — позиція в
  сховищі до перемикання; `ProductCard` прокидає як `onFavoriteRemoved`) → тост
  `FavoriteRemovedToast` «Прибрано з обраного · Повернути» з назвою товару: 6 с (`TOAST_MS`), фокус
  одразу на «Повернути» (серце зникає разом із карткою), Esc і «×» закривають; закрився з фокусом
  усередині — фокус на H1. Від `lg` тост вище за `CartToast` (`lg:bottom-40`), щоб «У кошик» з картки
  не накрив «Повернути». «Повернути» → `restoreFavorite` на колишнє місце, фокус на серце поверненої
  картки (`data-favorite-id`), оголошення «Повернуто в обране».

## Кнопки ← `src/components/FavoriteButton.tsx`, `src/components/FavoritesButton.tsx`

- `FavoriteButton` — на картці (`variant="card"`) і на сторінці товару (`"page"`): `aria-pressed`,
  `aria-label` «Додати в обране» / «Прибрати з обраного», `data-favorite-id`, необов'язковий `onRemoved`.
- `FavoritesButton` — серце в шапці (`Header`), посилання на `/favorites`: лічильник `favoritesBadge`
  (фон `coral-ink`), `aria-label` «Обране, {productsCount}» (порожньо — «Обране»); до гідратації —
  без лічильника. На `/favorites` — `aria-current="page"`, фон `pink-soft`, серце залите.
