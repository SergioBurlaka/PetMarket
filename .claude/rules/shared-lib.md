---
paths:
  - "src/lib/phone*.ts"
  - "src/lib/rateLimit*.ts"
  - "src/lib/clientIp*.ts"
---

# Спільні утиліти: телефон, ліміт запитів, IP

Використовують: оформлення (`orders.md`, `checkout.md`), телефон у шапці й підвалі
(`home-and-cache.md`), проксі Нової Пошти `/np/*` (`nova-poshta.md`), оновлення цін кошика (`cart.md`).

## Телефон ← `src/lib/phone.ts`

- `normalizePhone` — «067 123 45 67», «+38 (067)…» → `+380671234567`, не номер — `null`
  (також основа `telHref` і телефонів у JSON-LD: `site.phone.e164`, `StoreView.phone`, `home-and-cache.md`).
- `formatPhoneInput` — маска поля `+380 XX XXX XX XX` (`PHONE_PREFIX`), приймає вставлене «0671234567».
- `maskPhone` — `+380 67 *** ** 45` для сторінки подяки.
- `formatPhone` — номер для показу `+380 96 179 33 26` з будь-якого запису (не номер — `null`);
  ним `getSite` будує `site.phone.label` (шапка, підвал, плашки, блок «Продавець»), `href` — `telHref` без пробілів.

## Ліміт запитів і IP

- Ліміт ← `src/lib/rateLimit.ts`: інтерфейс `RateLimiter` асинхронний (`hit(key, now)`), щоб
  реалізацію з Postgres чи Redis підставити без змін у викликах. Зараз —
  `createMemoryRateLimiter` (ковзне вікно в пам'яті процесу, чистка після `sweepAfterKeys`
  ключів): оформлення — 5 спроб / 10 хв з IP. Продакшн — один контейнер `app` (`deploy.md`),
  тож ліміт у пам'яті діє; з кількома інстансами чи на serverless — майже ні (технічний борг у `README.md`).
- IP ← `src/lib/clientIp.ts`: `clientIpFrom` бере елемент `X-Forwarded-For` на позиції
  `TRUSTED_PROXY_HOPS` з кінця (перший елемент підробляє клієнт); ланцюжок коротший —
  `X-Real-IP`, інакше `unknown`; `0` — заголовкам не довіряємо, ліміт спільний (`direct`).
  Не задано чи невалідне — `DEFAULT_TRUSTED_PROXY_HOPS` = 1. Значення має відповідати
  кількості проксі на деплої, інакше ліміт обходиться підміною заголовка. У продакшені
  `docker-compose.prod.yml` задає `1` (перед застосунком лише Caddy, `deploy.md`).
- Інші ліміти на `createMemoryRateLimiter`: оновлення цін кошика (`quoteCart`) — `cart.md`;
  картки обраного (`getFavoriteCards`) — `favorites.md`;
  проксі `/np/*` — `nova-poshta.md`.
