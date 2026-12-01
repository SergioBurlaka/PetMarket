// Дерево категорій з плоского списку: пошук за шляхом slug, нащадки, хлібні крихти.
// Список невеликий (десятки) і кешується — тож дерево будуємо в пам'яті, без запитів на кожен крок.

export type CategoryNode = {
  id: number;
  name: string;
  slug: string;
  parent: number | null;
  order: number;
  /** Ім'я іконки з src/components/Icon.tsx (для плиток) */
  icon?: string | null;
};

export type CategoryTree = {
  byId: Map<number, CategoryNode>;
  children: Map<number | null, CategoryNode[]>;
};

export function buildCategoryTree(categories: CategoryNode[]): CategoryTree {
  const byId = new Map(categories.map((c) => [c.id, c]));
  const children = new Map<number | null, CategoryNode[]>();
  for (const c of categories) {
    // Батько, якого нема в списку, — категорію вважаємо кореневою
    const parent = c.parent !== null && byId.has(c.parent) ? c.parent : null;
    children.set(parent, [...(children.get(parent) ?? []), c]);
  }
  for (const list of children.values()) list.sort((a, b) => a.order - b.order || a.name.localeCompare(b.name, "uk"));
  return { byId, children };
}

export const childrenOf = (tree: CategoryTree, id: number | null): CategoryNode[] => tree.children.get(id) ?? [];

/** /catalog/litter/silica → «Силікагелеві»; кожен slug має бути дитиною попереднього. Невідомий шлях — null. */
export function findByPath(tree: CategoryTree, slugs: string[]): CategoryNode | null {
  let parentId: number | null = null;
  let current: CategoryNode | null = null;
  for (const slug of slugs) {
    const next: CategoryNode | undefined = childrenOf(tree, parentId).find((c) => c.slug === slug);
    if (!next) return null;
    current = next;
    parentId = next.id;
  }
  return current;
}

/** Категорія й усі її нащадки — каталог категорії показує й товари підкатегорій */
export function descendantIds(tree: CategoryTree, id: number): number[] {
  const ids = [id];
  for (const child of childrenOf(tree, id)) ids.push(...descendantIds(tree, child.id));
  return ids;
}

/** Предки від кореня до самої категорії */
export function ancestry(tree: CategoryTree, id: number): CategoryNode[] {
  const chain: CategoryNode[] = [];
  const seen = new Set<number>();
  for (let node = tree.byId.get(id); node && !seen.has(node.id); node = node.parent === null ? undefined : tree.byId.get(node.parent)) {
    seen.add(node.id);
    chain.unshift(node);
  }
  return chain;
}

/** URL категорії — склеєні slug предків: /catalog/litter/silica */
export const categoryHref = (tree: CategoryTree, id: number): string =>
  `/catalog/${ancestry(tree, id).map((c) => c.slug).join("/")}`;
