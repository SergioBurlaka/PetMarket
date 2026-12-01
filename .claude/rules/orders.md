---
paths:
  - "src/collections/Orders.ts"
  - "src/lib/orderNumber*.ts"
---

# Замовлення

Колекція `orders` — лише схема й нумерація. Оформлення з сайту (публічне створення,
перерахунок цін на сервері, списання зі складу) ще не реалізоване. Доступи — `cms-access.md`.

## Схема ← `src/collections/Orders.ts`

- `orderNumber` (unique, readOnly), `status`: `new` (за замовчуванням) | `confirmed` | `ready` |
  `shipped` | `done` | `cancelled`.
- `customerName`, `phone` (required); `comment` (покупця), `managerNote`.
- `items[]` (мінімум 1) — **знімок** на момент замовлення: `product` (relationship, при
  видаленні товару — `SET NULL`), `title`, `sku`, `unit` (`piece` | `kg`), `quantity`
  (штуки або грами, ≥ 1), `priceKopiyky` (за штуку або за 1 кг), `totalKopiyky`.
- `totalKopiyky` замовлення. Усі суми — `kopiykyField` (цілі копійки).
- `deliveryMethod`: `nova_poshta` → `npCity`/`npCityRef`, `npWarehouse`/`npWarehouseRef`
  (Ref — readOnly); `pickup` → `store` (relationship на `stores`). Поля показуються за умовою.

## Номер замовлення

- Формат `РРРР-NNNNNN` («2026-000001»): рік + порядковий номер у межах року, 6 цифр
  (`SEQUENCE_DIGITS`). Нулі попереду роблять рядкове сортування рівним числовому.
  ← `src/lib/orderNumber.ts`
- Номер видає лише сервер — хук `assignOrderNumber` (`beforeChange`): при `create` значення
  з запиту ігнорується, береться найбільший `orderNumber` (`sort: "-orderNumber"`) і
  `nextOrderNumber(yearInKyiv(), last)`; при `update` лишається `originalDoc.orderNumber`.
- Новий рік → нумерація з `000001` (останній номер з іншого року не враховується).
- Рік — за `Europe/Kyiv` (`yearInKyiv`): сервер може жити в UTC.
- Гонка: два одночасні замовлення можуть отримати однаковий номер — друге впаде на
  unique-індексі `orderNumber`, дубля не буде.
