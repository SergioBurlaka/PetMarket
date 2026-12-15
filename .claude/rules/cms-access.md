---
paths:
  - "src/access/**"
  - "src/collections/Users.ts"
---

# Доступи Payload (ролі, access)

## Ролі

- Персонал — колекція `users` (`auth: true`), поле `role`: `admin` (власник) | `manager`
  (продавець), за замовчуванням `manager`. `role` має `saveToJWT: true`. ← `src/collections/Users.ts`
- Перший користувач (екран «Створити першого користувача» на порожній БД) отримує
  `role: "admin"` — хук `beforeChange` при `create`, якщо `users` порожня. Інакше ніхто
  не зміг би керувати користувачами.
- Змінювати `role` (field access `create`/`update`) може лише admin — менеджер не підвищить
  собі роль. ← `isAdminField`
- `users`: create/delete — admin; read/update — admin усі, manager лише себе (`isAdminOrSelf`).
- Пункт меню «Користувачі» — лише адміну: `admin.hidden: ({ user }) => user?.role !== "admin"`.
  Доступи від цього не змінюються: менеджер редагує себе й пароль через меню акаунта
  `/admin/account`; `/admin/collections/users` для менеджера — 404.
- Опції `auth` (блокування після 5 спроб, сесія 8 год, cookies, лист відновлення пароля) і хук
  `beforeOperation` (пароль ≥ 12) — `staff-auth-security.md`.
- Покупці не мають акаунтів: увійти в адмінку може лише персонал. Сесію на сайті перевіряє
  браузер (`/api/users/me`, `/api/orders/count`) — смужка персоналу, `staff-access.md`.

## Функції доступу — `src/access/index.ts`

| Функція | Хто |
| :-- | :-- |
| `isAdmin` / `isAdminField` | лише `role === "admin"` (collection / field access) |
| `isStaff` | будь-який залогінений користувач (у `users` — лише персонал) |
| `anyone` | усі, включно з анонімом |
| `isAdminOrSelf` | admin — усі записи; інакше — `where id = user.id` |

## Матриця доступів

| Колекція / global | read | create | update | delete |
| :-- | :-- | :-- | :-- | :-- |
| `products` | анонім — лише `status: published`; персонал — усі | staff | staff | staff |
| `categories`, `animals`, `brands`, `media`, `stores` | anyone | staff | staff | staff |
| `pages` | anyone | admin | staff | admin |
| `siteSettings` (global) | anyone | — | staff | — |
| `orders` | staff | staff | staff | admin |
| `stockMovements` | staff | ніхто | ніхто | ніхто |
| `users` | admin / self | admin | admin / self | admin |

- Фільтр опублікованих товарів — `publishedOrStaff` у `src/collections/Products/index.ts`.
- `orders` закриті для відвідувачів: замовлення з сайту створює й читає лише сервер
  (`src/lib/queries/checkout.ts`, `overrideAccess: true`) після перевірок `createOrder` — `orders.md`.
- `stockMovements` пишеться лише серверним кодом з `overrideAccess: true` — див. `inventory.md`.
- Службові запити в хуках (`validateSkus`, `assignOrderNumber`) ідуть з `overrideAccess: true`
  і тим самим `req` (та сама транзакція).
