// Лічильники для фільтрів («Бренд: Optimeal 14») з легких рядків товарів (лише id зв'язків).
// Каталог невеликий (сотні товарів) — рахувати в пам'яті простіше й дешевше, ніж N запитів count.

import { type CategoryTree, childrenOf, descendantIds } from "./categoryTree";

export type FacetRow = { brand: number | null; animals: number[]; category: number | null };

export type Option = { id: number; slug: string; name: string };

export type FacetOption = { slug: string; name: string; count: number };

const countBy = (ids: (number | null)[]) => {
  const counts = new Map<number, number>();
  for (const id of ids) if (id !== null) counts.set(id, (counts.get(id) ?? 0) + 1);
  return counts;
};

/**
 * Опції групи з кількістю товарів. Порожні (0) не показуємо, окрім уже вибраних —
 * інакше вибраний фільтр не було б чим зняти.
 */
function facet(counts: Map<number, number>, options: Option[], selected: string[]): FacetOption[] {
  return options
    .map((o) => ({ slug: o.slug, name: o.name, count: counts.get(o.id) ?? 0 }))
    .filter((o) => o.count > 0 || selected.includes(o.slug));
}

/** Бренди — спершу ті, де більше товарів */
export function brandFacet(rows: FacetRow[], brands: Option[], selected: string[]): FacetOption[] {
  return facet(countBy(rows.map((r) => r.brand)), brands, selected).sort(
    (a, b) => b.count - a.count || a.name.localeCompare(b.name, "uk"),
  );
}

/** Тварини — у порядку з CMS (як у меню) */
export function animalFacet(rows: FacetRow[], animals: Option[], selected: string[]): FacetOption[] {
  return facet(countBy(rows.flatMap((r) => r.animals)), animals, selected);
}

/** Дочірні категорії, у гілці яких є хоч один товар з rows (чипи підкатегорій, плитки тварини) */
export function childrenWithProducts(tree: CategoryTree, parentId: number | null, rows: FacetRow[]) {
  const present = new Set(rows.flatMap((r) => (r.category === null ? [] : [r.category])));
  return childrenOf(tree, parentId).filter((child) => descendantIds(tree, child.id).some((id) => present.has(id)));
}
