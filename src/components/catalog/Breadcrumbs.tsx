import Link from "next/link";

export type Crumb = { name: string; href: string };

/** Хлібні крихти; останній пункт — поточна сторінка (без посилання) */
export function Breadcrumbs({ items }: { items: Crumb[] }) {
  return (
    <nav aria-label="Хлібні крихти" className="pb-2 pt-5 text-sm">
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
