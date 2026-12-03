// Текстові сторінки сайту (/delivery, /about, /returns, /privacy, /terms) і дані продавця.
// Чиста логіка без Payload і React — використовують колекція pages, seed, сторінки й підвал.

/** Фіксований набір сторінок: адреса = slug, у select колекції — ці підписи */
export const PAGE_LABELS = {
  delivery: "Доставка і оплата",
  about: "Про нас",
  returns: "Повернення товару",
  privacy: "Політика конфіденційності",
  terms: "Публічна оферта",
} as const;

export type PageSlug = keyof typeof PAGE_LABELS;

export const PAGE_SLUGS = Object.keys(PAGE_LABELS) as PageSlug[];

export const isPageSlug = (value: unknown): value is PageSlug => typeof value === "string" && value in PAGE_LABELS;

/** Юридичні документи: внизу — «Оновлено: …» і блок «Продавець» */
export const LEGAL_PAGES: readonly PageSlug[] = ["privacy", "terms"];

export type Seller = {
  name?: string | null;
  taxId?: string | null;
  address?: string | null;
  email?: string | null;
};

const clean = (value: string | null | undefined): string | null => value?.trim() || null;

/**
 * Рядок продавця для підвалу: «ФОП Іваненко І. І., РНОКПП 1234567890».
 * Без найменування код нічого не каже покупцю — тоді null (рядок не показуємо).
 */
export function sellerLine({ name, taxId }: Pick<Seller, "name" | "taxId">): string | null {
  const sellerName = clean(name);
  if (!sellerName) return null;
  const code = clean(taxId);
  return code ? `${sellerName}, РНОКПП ${code}` : sellerName;
}

export type SellerRow = { label: string; value: string; href?: string };

/**
 * Рядки блоку «Продавець» на /terms і /privacy. Порожні поля пропускаються — жодних заглушок.
 * Телефон — з налаштувань сайту; сам по собі блок не створює: без жодного поля продавця — [].
 */
export function sellerRows(seller: Seller, phone: { label: string; href: string } | null): SellerRow[] {
  const name = clean(seller.name);
  const taxId = clean(seller.taxId);
  const address = clean(seller.address);
  const email = clean(seller.email);
  if (!name && !taxId && !address && !email) return [];
  const rows: SellerRow[] = [];
  if (name) rows.push({ label: "Найменування", value: name });
  if (taxId) rows.push({ label: "РНОКПП", value: taxId });
  if (address) rows.push({ label: "Адреса", value: address });
  if (phone) rows.push({ label: "Телефон", value: phone.label, href: phone.href });
  if (email) rows.push({ label: "Email", value: email, href: `mailto:${email}` });
  return rows;
}

const updatedFormat = new Intl.DateTimeFormat("uk-UA", { day: "numeric", month: "long", year: "numeric", timeZone: "Europe/Kyiv" });

/** «3 грудня 2026» — без «р.», який додає Intl; некоректна дата — null */
export function formatUpdatedAt(iso: string | null | undefined): string | null {
  if (!iso) return null;
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return null;
  return updatedFormat.format(date).replace(/\s*р\.$/, "");
}
