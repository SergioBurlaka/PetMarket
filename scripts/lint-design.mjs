// Перевірка шкали дизайну: шрифти й радіуси — лише токени (docs/design-system.md, «Шкала»).
// У .ts/.tsx — без довільних `text-[15px]` / `rounded-[18px]` і без класів, яких у шкалі нема
// (Tailwind такі мовчки не генерує). У .css/.scss — `font-size` / `border-radius` лише через змінні.
// Перевіряються файли src/, які відстежує git. Свідомий виняток — коментар `design-scale-ignore`
// у тому ж рядку. Запуск: npm run lint:design
// Свідомо не перевіряються інлайн-стилі в TS (`fontSize`, `borderRadius`): так задані лише картинка
// для соцмереж (opengraph-image.tsx), лист відновлення пароля й лічильник символів адмінки — не сторінки сайту.

import { execFileSync } from "node:child_process";
import { readFileSync, realpathSync } from "node:fs";
import { fileURLToPath } from "node:url";

const CODE_RULES = [
  { pattern: /(?<![\w-])text-\[(?:\d|\.\d|min\(|max\(|clamp\(|calc\()[^\]]*\]/g, why: "довільний розмір шрифту — візьми text-xs…text-4xl" },
  { pattern: /(?<![\w-])rounded(?:-[a-z]{1,2})?-\[[^\]]*\]/g, why: "довільний радіус — візьми rounded-xl / 2xl / 3xl / full" },
  { pattern: /(?<![\w-])text-(?:2xs|[5-9]xl)(?![\w-])/g, why: "розміру нема в шкалі (12…48)" },
  { pattern: /(?<![\w-])rounded(?:-[a-z]{1,2})?-(?:xs|sm|md|lg|[4-9]xl)(?![\w-])/g, why: "радіуса нема в шкалі (xl, 2xl, 3xl, full)" },
];

// Значення — лише змінна (var(--…)), 0 чи inherit; числа в px/rem/em — повз шкалу
const STYLE_RULES = [
  { pattern: /(?<![\w-])font-size:\s*[\d.]+(?:px|rem|em)\b/g, why: "font-size числом — візьми var(--text-*) / var(--mps-text-*)" },
  {
    pattern: /(?<![\w-])border(?:-(?:top|bottom|start|end)-(?:left|right|start|end))?-radius:\s*(?:[1-9][\d.]*|0?\.\d+)(?:px|rem|em)\b/g,
    why: "border-radius числом — візьми var(--radius-*) / var(--mps-radius-*)",
  },
];

const IGNORE = "design-scale-ignore";

/** Порушення в одному файлі: { line, text, why }. `path` — лише для вибору правил за розширенням */
export function findViolations(path, source) {
  const rules = /\.(?:css|scss)$/.test(path) ? STYLE_RULES : /\.(?:ts|tsx)$/.test(path) ? CODE_RULES : [];
  const found = [];
  source.split(/\r?\n/).forEach((line, index) => {
    if (line.includes(IGNORE)) return;
    for (const { pattern, why } of rules) {
      for (const match of line.matchAll(pattern)) found.push({ line: index + 1, text: match[0], why });
    }
  });
  return found;
}

function main() {
  // -z: шляхи з кирилицею без екранування git-ом
  const files = execFileSync("git", ["ls-files", "-z", "src"], { encoding: "utf8" })
    .split("\0")
    .filter((file) => /\.(?:ts|tsx|css|scss)$/.test(file));
  let total = 0;
  for (const file of files) {
    for (const v of findViolations(file, readFileSync(file, "utf8"))) {
      console.error(`${file}:${v.line}  ${v.text}  — ${v.why}`);
      total += 1;
    }
  }
  if (total > 0) {
    console.error(`\nlint:design: ${total} значень поза шкалою`);
    process.exit(1);
  }
  console.log(`lint:design: ${files.length} файлів, усе на шкалі`);
}

// Запущено як скрипт, а не імпортовано тестом. realpath і регістр — щоб на Windows (інший регістр
// літери диска, subst, junction) перевірка не пропускалась мовчки з кодом 0
function samePath(a, b) {
  const norm = (p) => realpathSync(p);
  return process.platform === "win32" ? norm(a).toLowerCase() === norm(b).toLowerCase() : norm(a) === norm(b);
}

if (process.argv[1] && samePath(fileURLToPath(import.meta.url), process.argv[1])) main();
