---
paths:
  - "src/components/ProductCard.tsx"
  - "src/components/ProductImage.tsx"
  - "src/components/badges.ts"
---

# Картка товару

View-модель `ProductCardView` (`toProductCard`, ціна, бейдж, `action`, `quickAdd`) і «Хіти» головної —
`home-and-cache.md`. Кошик — `cart.md`, обране — `favorites.md`. UI — `docs/design-system.md`.

## Картка ← `src/components/ProductCard.tsx`

- Спільна для «Хітів» головної (`BestSellers`), сітки каталогу й «Схожих товарів»; клієнтська.
  Приймає `ProductCardView`, `tone` (фон квадрата) і `imageSizes` (`sizes` для `next/image`).
- Фото — спільний `ProductImage` (`src/components/ProductImage.tsx`; і в галереї сторінки товару):
  відступ (`inset-[12%]` у картці, `inset-[10%]` на сторінці), `object-contain` і
  `mix-blend-multiply` — білий фон пекшоту зливається з кольором квадрата. Кольори бейджа —
  `badgeClass` (`src/components/badges.ts`).
- В наявності — «В наявності» (`text-success`); інакше «Під замовлення».
- Кнопка за `action`: `add` (є `quickAdd`) — кнопка «У кошик» (navy) чи «Замовити» (lavender,
  нема в наявності), додає 1 шт у кошик (`preorder`, якщо нема в наявності). `weight` / `packs` —
  посилання на сторінку товару «Обрати вагу →» / «Обрати фасування →», контурне (`chooseClass`:
  `border-[1.5px] border-navy bg-white text-navy`), щоб не плутати з «У кошик», яка справді кладе
  в кошик. У картці вужчій за 11rem (`@max-[11rem]`, телефон) фасування — «Фасування →»;
  `aria-label` завжди повний: «{Обрати вагу|Обрати фасування}: {назва}».
- Проп `hideHitBadge` ховає лише бейдж `hit` (передає `BestSellers`).
- «Обране» — `FavoriteButton` (`variant="card"`).
- Картки в ряду сітки однакові: рядок бренду є завжди (`min-h-5`, `truncate`; без бренду —
  порожній), назва — `line-clamp-2` з повною назвою в атрибуті `title` посилання.
- **Уся картка клікабельна (stretched link).** Справжнє посилання одне — назва
  `<Link data-card-link>`; її `::after` (`absolute inset-0 rounded-3xl`) накриває весь
  `article` (`relative`). `overflow: hidden` від `line-clamp` на `h3` його не обрізає, бо
  контейнер псевдоелемента — `article`, а не `h3`: не додавати `position`/`transform`/`filter`
  посиланню, `h3` і блоку між ними.
- Кнопки над накладкою: `FavoriteButton` варіант `card` має `z-10`, кнопка «У кошик» /
  посилання-кнопка на вагу чи фасування (обидві від `BUTTON_BASE`) — `relative z-10`. Новий інтерактивний елемент
  у картці — теж `relative z-10`; не вкладати `a`/`button` у посилання і не вішати `onClick` на
  `article` (Ctrl/Cmd/середній клік працюють завдяки справжньому посиланню).
- `FavoriteButton` стоїть у DOM після назви (`absolute` відносно `article`, у куті фото) —
  порядок Tab: назва → «Обране» → кошик.
- Фокус: рамка навколо всієї картки — `CARD_FOCUS` на `article`
  (`has-[a[data-card-link]:focus-visible]:outline-2 / outline-offset-4 / outline-navy`);
  у посилання `focus-visible:outline-none`.
- Наведення: `group` на `article`; обгортка фото — `group-hover:scale-[1.03]`,
  `transition-transform duration-200`, вимкнено під `motion-reduce`; назва `group-hover:text-navy`.
  Масштаб — на обгортці в картці, не в `ProductImage` (галерея сторінки товару не зачеплена).
- Відоме обмеження (рішення користувача): текст картки не виділяється звичайним перетягуванням
  мишею (накладка починає drag посилання) — Alt+перетягування в Chromium/Firefox або Ctrl+A;
  повний текст є на сторінці товару.
- Блок ціни залежить від ширини **картки** й виду кнопки, а не екрана чи довжини ціни: `@container`
  на `article`, пороги — `PRICE_ROW`. Вужча за поріг — ціна зверху, кнопка під нею
  (`w-full justify-center`); від порогу — ціна ліворуч, кнопка праворуч (`w-auto`, `items-end`).
  Поріг: `16rem` для «У кошик» / «Замовити» / «Обрати вагу», `19.5rem` для фасувань («Обрати
  фасування →» ~186 px поруч із «від 329 ₴»). 16rem — рішення користувача, не знижувати: у ~230 px
  «від 329 ₴» і «У кошик» в один рядок не вміщаються; у каталозі на 1366 px ціна над кнопкою —
  навмисно. Через окремий поріг в одному ряду картка з фасуваннями може мати ціну над кнопкою, а
  сусідні — ліворуч (рішення користувача); кнопки все одно притиснуті донизу. Класи `PRICE_ROW` —
  повністю літеральні (Tailwind знаходить класи лише так).
- Не давати картці `contain: paint` чи `overflow-hidden` — обріжуть рамку фокусу (`outline-offset-4`).
- `h-full` на картці й `mt-auto` у блоці ціни — кнопки в ряду сітки на одному рівні; рядок старої
  ціни є завжди (`min-h-5`, без знижки — порожній), тож ціни в ряду теж на одній лінії.
