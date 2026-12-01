---
paths:
  - "src/collections/StockMovements.ts"
  - "src/collections/Products/hooks/logStockMovements.ts"
  - "src/lib/stock*.ts"
---

# Склад (залишки, журнал `stockMovements`)

## Залишки

- Склад спільний на всі магазини: `stockQuantity` — одне ціле число ≥ 0 на товар або на
  кожне фасування (`variants[].stockQuantity`); для товару на вагу — грами.
  ← `stockQuantityField` у `src/fields/index.ts`
- Копія товару отримує залишок 0 (`beforeDuplicate`).
- Залишок змінювати лише через Payload API: від нього залежить похідне поле `inStock`
  (фільтр «В наявності»), яке перераховує хук `setDerivedFields` (`catalog.md`).

## Журнал `stockMovements` ← `src/collections/StockMovements.ts`

- Поля: `product` (relationship, необов'язкове), `productTitle`, `productSku` (знімок),
  `variantSku` (null — залишок самого товару), `delta`, `quantityAfter`,
  `reason` (`manual` | `order` | `inventory`), `user`, `note`. Сортування — `-createdAt`.
- Журнал незмінний і закритий для API: `create`/`update`/`delete` — `() => false`, read — staff.
  Пише лише серверний код з `overrideAccess: true`.
- Назва й артикул товару — знімок: FK `product` має `ON DELETE SET NULL`, тож товар з історією
  руху видаляється, а записи журналу лишаються зрозумілими.

## Коли пишеться рух

- Хук `logStockMovements` (`afterChange` товару, `src/collections/Products/hooks/logStockMovements.ts`):
  лише при `update` — початковий залишок нового товару рухом не вважається.
  `reason: "manual"`, `user` — поточний користувач (null, якщо зміна без користувача).
  Запис іде з тим самим `req` — у тій самій транзакції, що й збереження товару.
- Що є рухом — `computeStockChanges(previous, next)` (`src/lib/stock.ts`):
  - зміна `stockQuantity` товару → рух з `variantSku: null`;
  - фасування зіставляються за **`id` рядка масиву**, не за артикулом — перейменування
    артикула не є рухом;
  - додане фасування з ненульовим залишком → надходження на весь залишок;
  - видалене фасування з ненульовим залишком → списання до 0;
  - null/відсутній залишок рахується як 0.
- Тому все, що перезаписує `variants` (напр. seed), має передавати наявні `id` фасувань —
  інакше журнал отримає хибні «списання + надходження».
- `reason: "order"` / `"inventory"` є в схемі, але коду, що їх пише, ще нема.
