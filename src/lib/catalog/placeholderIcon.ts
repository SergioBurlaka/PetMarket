// Іконка заглушки замість фото товару — іконка його категорії першого рівня (поле «Іконка» в адмінці,
// ті самі, що на плитках категорій головної). Окремої мапи «slug → іконка» в коді нема: іконку
// змінює менеджер, і заглушки змінюються разом із плитками.

import { type IconName, iconOr } from "@/components/Icon";

import { ancestry, type CategoryTree } from "./categoryTree";

/** Запасна іконка: товар без категорії, категорія невідома або без іконки */
export const PLACEHOLDER_FALLBACK_ICON: IconName = "paw";

/** Корінь дерева беремо з уже кешованого дерева категорій — без запитів до БД на кожну картку */
export function placeholderIcon(tree: CategoryTree, categoryId: number | null | undefined): IconName {
  if (categoryId === null || categoryId === undefined) return PLACEHOLDER_FALLBACK_ICON;
  const root = ancestry(tree, categoryId)[0];
  return iconOr(root?.icon, PLACEHOLDER_FALLBACK_ICON);
}
