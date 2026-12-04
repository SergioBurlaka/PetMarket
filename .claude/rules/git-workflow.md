# Git-процес My Pets Shop

## Гілки

- **Одна задача — одна гілка.** Ніколи не комітити напряму в `main`
  (хук `guard.mjs` це блокує).
- Назва: `<тип>/<коротко-kebab-case>` від свіжого `main`. Для завдань з `docs/tasks/` —
  з номером: `feat/01-payload-setup`, `feat/02-home-from-cms`; інше — `fix/cart-total`,
  `chore/update-deps`, `docs/sync-2026-12-01`.
- Remote — GitHub `origin`. У `main` потрапляє лише через **pull request**: після зеленого
  рев'ю й тестів — `git push -u origin <гілка>` → `gh pr create --base main` (пуш і PR —
  за запитом користувача). Мерж PR робить користувач.
- **Перед кожним пушем у гілку, що вже має PR, — перевір, чи PR ще відкритий:**
  `gh pr list --head <гілка> --state all --json number,state`. Перевіряти безпосередньо перед
  пушем, а не лише на початку роботи: користувач може змерджити PR будь-коли. Коміт, запушений у
  гілку вже злитого чи закритого PR, у `main` **не потрапить** — код загубиться непомітно.
  PR `MERGED` / `CLOSED` → у стару гілку не пушити: нова гілка від свіжого `origin/main`,
  `git cherry-pick` потрібних комітів, пуш, новий PR. Опис злитого PR не редагувати.

## Коміти — Conventional Commits

Формат: `<тип>(<scope>)?: <що зроблено>` — англійською, наказовий спосіб, без крапки.

| Тип | Коли |
| :-- | :-- |
| `feat` | нова поведінка для користувача чи менеджера |
| `fix` | виправлення бага |
| `chore` | залежності, конфіг, інфраструктура, тулінг — без зміни поведінки |
| `refactor` | зміна структури без зміни поведінки |
| `test` | лише тести |
| `docs` | лише документація (`CLAUDE.md`, `README.md`, `.claude/rules/`, `docs/`) |

Scope — шар або модуль: `cms`, `catalog`, `inventory`, `orders`, `home`, `ui`, `lib`, `seed`.
Приклад: `feat(cms): add products collection with variants`.

- **Кілька комітів на задачу**, кожен — завершений логічний крок, що компілюється
  (наприклад: `chore: upgrade next for payload` → `feat(cms): add payload + postgres` →
  `feat(cms): collections` → `feat(seed): seed demo catalog`).
- Виправлення після рев'ю — окремим `fix:`-комітом, не amend уже показаного.
- Зміна колекцій Payload і перегенерований `src/payload-types.ts` (і міграції, якщо є) — в одному коміті.

## Чого не робити без явного дозволу користувача

`git push` і `gh pr create` (без запиту), `git push --force`, `git reset --hard`, `git rebase` опублікованих гілок,
merge у `main`, видалення гілок, `--no-verify`.
