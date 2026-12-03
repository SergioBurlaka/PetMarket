// Розбір docs/content/pages-draft.md для seed: розділи «## slug: …» → поля сторінки й Markdown тексту.
// Чиста функція без файлової системи й Payload; перетворення Markdown → Lexical робить seed.

import { isPageSlug, type PageSlug } from "./pages";

export type PageDraft = {
  slug: PageSlug;
  title: string;
  intro: string | null;
  seoDescription: string | null;
  /** Markdown тексту: заголовки вже на рівні сторінки (## — H2, ### — H3) */
  markdown: string;
};

const SECTION = /^## slug:\s*(\S+)\s*$/;
const META = /^- (title|intro|seoDescription):\s*(.*)$/;
const BLOCK_START = /^(#{1,6} |[-*] |\d+\. |---\s*$)/;

/**
 * Текст розділу → Markdown сторінки:
 * - цитати «> …» — нотатки для власників («Чернетка. Перевірити з юристом»), на сайт не йдуть;
 * - у чернетці розділи — «###» (під «## slug:»), на сторінці це H2 — тому рівень підвищуємо на один;
 * - рядки, перенесені всередині абзацу чи пункту списку, склеюємо пробілом — інакше конвертер
 *   міг би зробити з переносу розрив рядка.
 */
function bodyMarkdown(lines: string[]): string {
  const out: string[] = [];
  for (const raw of lines) {
    const line = raw.trimEnd();
    if (line.startsWith(">") || /^---\s*$/.test(line)) continue;
    const heading = /^(#{3,6}) (.*)$/.exec(line);
    if (heading) {
      out.push(`${heading[1].slice(1)} ${heading[2]}`);
      continue;
    }
    const prev = out.at(-1);
    if (line && prev && !prev.startsWith("#") && !BLOCK_START.test(line)) {
      out[out.length - 1] = `${prev} ${line.trim()}`;
      continue;
    }
    out.push(line);
  }
  return out.join("\n").replace(/\n{3,}/g, "\n\n").trim();
}

/** Усі сторінки з чернетки; невідомий slug чи розділ без title — помилка (seed не має мовчки пропустити сторінку) */
export function parsePagesDraft(source: string): PageDraft[] {
  const sections: { slug: string; lines: string[] }[] = [];
  for (const line of source.replace(/\r\n?/g, "\n").split("\n")) {
    const start = SECTION.exec(line);
    if (start) sections.push({ slug: start[1], lines: [] });
    else sections.at(-1)?.lines.push(line);
  }

  return sections.map(({ slug, lines }) => {
    if (!isPageSlug(slug)) throw new Error(`Чернетка сторінок: невідомий slug «${slug}»`);
    const meta: Record<string, string> = {};
    const body: string[] = [];
    let inMeta = true;
    for (const line of lines) {
      const field = inMeta ? META.exec(line) : null;
      if (field) meta[field[1]] = field[2].trim();
      else if (inMeta && line.trim() === "") continue;
      else {
        inMeta = false;
        body.push(line);
      }
    }
    if (!meta.title) throw new Error(`Чернетка сторінок: у «${slug}» немає title`);
    return {
      slug,
      title: meta.title,
      intro: meta.intro || null,
      seoDescription: meta.seoDescription || null,
      markdown: bodyMarkdown(body),
    };
  });
}
