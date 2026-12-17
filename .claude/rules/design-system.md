---
paths:
  - "src/app/(frontend)/**"
  - "src/components/**"
  - "src/config/**"
  - "src/app/(payload)/custom.scss"
  - "scripts/lint-design*.mjs"
---

# Дизайн-система (UI)

**Перед будь-якою зміною UI прочитай `docs/design-system.md`** — там макети сторінок,
логотип, кольори-токени, типографіка, форми й компоненти, ключові рішення макетів і заглушки.

- Токени — лише в `src/app/(frontend)/globals.css` (`@theme`); нові кольори «на око» не додавати.
  Компоненти адмінки (`src/components/admin/`) беруть кольори з дзеркала `--mps-*` у
  `src/app/(payload)/custom.scss` — змінювати разом із `globals.css`.
- Шрифти й радіуси — лише шкала (`docs/design-system.md`, «Шкала»): `text-xs`…`text-4xl`,
  `rounded-xl` / `2xl` / `3xl` / `full`; у CSS — `var(--text-*)` / `var(--radius-*)`, в адмінці —
  `var(--mps-text-*)` / `var(--mps-radius-*)`. Ніяких `text-[Npx]` / `rounded-[Npx]`.
- `npm run lint:design` ← `scripts/lint-design.mjs` (тест — `scripts/lint-design.test.mjs`), крок CI
  після `lint`. Перевіряє `.ts`/`.tsx`/`.css`/`.scss` у `src/`, які відстежує git (`git ls-files`):
  у коді — довільні `text-[…]` (число, `min(`/`max(`/`clamp(`/`calc(`) і `rounded*-[…]`, класи
  поза шкалою (`text-2xs`, `text-5xl`…, `rounded-sm`/`md`/`lg`/`4xl`…, і для кутів —
  `rounded-t-lg` тощо); у стилях — `font-size` / `border-radius` числом у px/rem/em (0 і змінні —
  можна). Свідомий виняток — коментар `design-scale-ignore` у тому ж рядку. Не перевіряє інлайн-стилі
  в TS (`fontSize`, `borderRadius`): так задані лише `opengraph-image.tsx`, лист відновлення пароля
  (`passwordResetEmail.ts`) і лічильник символів адмінки (`CharCounter`) — не сторінки сайту.
- Зміни в дизайн-системі (новий токен, компонент, рішення) — фіксувати в `docs/design-system.md`.
