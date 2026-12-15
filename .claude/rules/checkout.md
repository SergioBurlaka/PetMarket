---
paths:
  - "src/app/(frontend)/checkout/**"
  - "src/components/checkout/**"
  - "src/config/checkout.ts"
  - "src/lib/orders/clientStorage*.ts"
---

# Оформлення на сайті

Сторінки `/checkout` і `/checkout/thanks`, сховище браузера оформлення. Server action
`placeOrder`, `createOrder`, ціни з бази, схема запиту, захист від спаму — `orders.md`. Підказки
Нової Пошти — `nova-poshta.md`. Кошик, `useCartQuote` — `cart.md`. Телефон — `shared-lib.md`.
UI — `docs/design-system.md`.

## Сторінка `/checkout` ← `src/app/(frontend)/checkout/page.tsx`, `src/components/checkout/`

- Сервер: `await connection()`, магазини — `getStores()`, токен форми; `noindex, nofollow`.
- `CheckoutView` (клієнтський): до гідратації — заглушка; порожній кошик → `router.replace("/cart")`
  (крім щойно оформленого). Кроки: Контакти → Як отримати → Коментар; праворуч `OrderSummaryPanel`
  (позиції, «Змінити» → `/cart`, доставка з `deliveryOptions`, «Разом», кнопка).
- За замовчуванням `nova_poshta`; самовивіз показується, лише якщо є магазини.
- `NovaPoshtaFields` — місто й пункт з підказками НП, при збої НП — ручні поля (`nova-poshta.md`).
  Блок лишається змонтованим (`hidden`) і при самовивозі: його стан має збігатися з полями форми
  після перемикання туди й назад. Поля форми — `fields.tsx`
  (`TextField`, `TextAreaField`, `GroupError`; помилка — `aria-invalid` + `aria-describedby`).
- Поле телефону — `onChange` з `usePhoneInput` (`usePhoneInput.ts`): значення — `formatPhoneInput`,
  курсор — `phoneCaretAfterFormat` (`shared-lib.md`), ставиться `setSelectionRange` у
  `useLayoutEffect` до відмальовки й лише якщо поле у фокусі. Без цього React після запису
  відформатованого значення ставить курсор у кінець, і правка посередині номера «стрибає».
- Валідація тією самою схемою: помилки показуються після першої спроби; фокус — на перше поле з
  помилкою. Позиції «Немає в продажу» (`useCartQuote`) блокують відправку — одна плашка з
  посиланням у кошик. Ціни, які сторінка оновила сама, показуються списком «Ціни оновлено…».
- Відправка: `idempotencyKey` = `crypto.randomUUID()` один на спробу (збій мережі → повтор з тим
  самим ключем); `lines` — `orderLines(cart)`, `seenTotalKopiyky` — сума кошика.
  `cart_changed` → `applyChanges` оновлює кошик, плашка «Кошик змінився» з переліком, покупець
  підтверджує ще раз. Успіх → контакти й вибір НП у `mps-checkout-v1`, підсумок у `mps-last-order`,
  `clearCart()`, `router.replace("/checkout/thanks")`.
- Під кнопкою й `confirmNote` — рядок згоди: «Підтверджуючи замовлення, ви погоджуєтеся з умовами
  публічної оферти (`/terms`) і політикою конфіденційності (`/privacy`)». Без чекбокса — оформлення
  означає прийняття оферти. Посилання — `target="_blank"` (щоб не загубити заповнену форму) зі
  `sr-only`-підказкою «(відкриється в новій вкладці)». Тексти — `consent*`, `newTabHint`.
- Тексти — `checkoutTexts`, `deliveryOptions` у `src/config/checkout.ts`.

## Сторінка подяки `/checkout/thanks` ← `src/components/checkout/ThanksView.tsx`

- Сервер замовлення не читає (лише телефон магазину з `getSite`). Номер, маскований телефон і
  доставка — лише з sessionStorage `mps-last-order` цієї вкладки (`readLastOrder`); нема чи
  зіпсоване — загальний текст без номера. Пункт НП — `npPoint` («у відділення №12, Запоріжжя»),
  ручне введення — `npWarehouse` як ввів покупець. Замовлення за номером сервер не віддає: номери
  послідовні, чужі дані можна було б перебрати.

## Сховище браузера ← `src/lib/orders/clientStorage.ts`

| Ключ | Де | Значення |
| :-- | :-- | :-- |
| `mps-checkout-v1` | localStorage | `{name, phone, np}` — підставляються в наступне оформлення (`parseContacts`). `np` — `{city, kind, warehouse}` останнього вибору з підказок (zod-схема; пункт іншого виду, ніж `kind`, — відкидається); ручні поля й самовивіз попередній `np` не стирають |
| `mps-last-order` | sessionStorage | `OrderSummary` (`saveLastOrder` / `parseLastOrder`: номер `\d{4}-\d{6}`) |
