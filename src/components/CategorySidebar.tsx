import Link from "next/link";
import { animalNav } from "@/data/home";
import { Icon } from "./Icon";
import { toneBg } from "./tones";

export function CategorySidebar() {
  return (
    <nav aria-label="Тварини" className="w-full rounded-3xl bg-mist p-3 lg:w-[280px] lg:shrink-0">
      <ul className="grid grid-cols-2 gap-1 sm:grid-cols-3 lg:grid-cols-1">
        {animalNav.map((c) => (
          <li key={c.label}>
            <Link
              href={c.href}
              className={`flex items-center gap-3 rounded-[14px] px-3 py-3 text-base font-medium transition hover:bg-white ${
                c.tone === "coral" ? "text-coral-ink" : "text-navy"
              }`}
            >
              <span className={`flex size-9 shrink-0 items-center justify-center rounded-[10px] ${toneBg[c.tone]}`}>
                <Icon name={c.icon} size={18} />
              </span>
              <span className="flex-1">{c.label}</span>
              <Icon name="chevron" size={14} strokeWidth={2} className="hidden text-subtle lg:block" />
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
