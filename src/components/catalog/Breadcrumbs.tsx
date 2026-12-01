import Link from "next/link";

import { absoluteUrl } from "@/lib/siteUrl";

export type Crumb = { name: string; href: string };

/** Хлібні крихти + JSON-LD BreadcrumbList; останній пункт — поточна сторінка (без посилання) */
export function Breadcrumbs({ items }: { items: Crumb[] }) {
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, i) => ({ "@type": "ListItem", position: i + 1, name: item.name, item: absoluteUrl(item.href) })),
  };

  return (
    <nav aria-label="Хлібні крихти" className="pb-2 pt-5 text-sm">
      <script
        type="application/ld+json"
        // «<» екрануємо, щоб назва категорії не могла закрити тег script
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }}
      />
      <ol className="flex flex-wrap items-center gap-2">
        {items.map((item, i) => {
          const isLast = i === items.length - 1;
          return (
            <li key={item.href} className="flex items-center gap-2">
              {isLast ? (
                <span aria-current="page" className="font-medium text-ink">
                  {item.name}
                </span>
              ) : (
                <>
                  <Link href={item.href} className="text-muted hover:text-navy">
                    {item.name}
                  </Link>
                  <span aria-hidden="true" className="text-subtle-2">
                    /
                  </span>
                </>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
