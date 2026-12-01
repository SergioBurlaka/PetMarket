// Дані каталогу: товари сторінки, лічильники фільтрів, підкатегорії з товарами.
// Кешуються через src/lib/cache.ts (аргументи — частина ключа), скидаються хуками Payload.

import config from "@payload-config";
import { getPayload, type Where } from "payload";

import { cached, TAGS } from "@/lib/cache";
import { buildCategoryTree, type CategoryNode, type CategoryTree } from "@/lib/catalog/categoryTree";
import { animalFacet, brandFacet, childrenWithProducts, type FacetOption, type FacetRow, type Option } from "@/lib/catalog/facets";
import type { CatalogFilters } from "@/lib/catalog/params";
import { buildProductsWhere, catalogSort } from "@/lib/catalog/where";
import { type ProductCardView, toProductCard } from "@/lib/productView";

import { PUBLISHED } from "./filters";
import { PRODUCT_CARD_POPULATE, PRODUCT_CARD_SELECT } from "./productCard";
import { AS_VISITOR, getAnimals } from "./site";

export const CATALOG_PAGE_SIZE = 24;

/** Усі категорії плоским списком — дерево будується в пам'яті (src/lib/catalog/categoryTree.ts) */
const getCategoryNodes = cached(
  async (): Promise<CategoryNode[]> => {
    const payload = await getPayload({ config });
    const { docs } = await payload.find({
      collection: "categories",
      pagination: false,
      depth: 0,
      select: { name: true, slug: true, parent: true, order: true, icon: true },
      ...AS_VISITOR,
    });
    return docs.map((c) => ({
      id: c.id,
      name: c.name,
      slug: c.slug ?? "",
      parent: typeof c.parent === "number" ? c.parent : (c.parent?.id ?? null),
      order: c.order ?? 0,
      icon: c.icon,
    }));
  },
  [TAGS.categories],
  "catalog:categories",
);

export async function getCategoryTree(): Promise<CategoryTree> {
  return buildCategoryTree(await getCategoryNodes());
}

export const getBrandOptions = cached(
  async (): Promise<Option[]> => {
    const payload = await getPayload({ config });
    const { docs } = await payload.find({
      collection: "brands",
      sort: "name",
      pagination: false,
      depth: 0,
      select: { name: true, slug: true },
      ...AS_VISITOR,
    });
    return docs.map((b) => ({ id: b.id, slug: b.slug ?? "", name: b.name }));
  },
  [TAGS.brands],
  "catalog:brands",
);

export async function getAnimalOptions(): Promise<Option[]> {
  return (await getAnimals()).map((a) => ({ id: Number(a.id), slug: a.slug, name: a.name }));
}

type ProductsPage = { products: ProductCardView[]; total: number; totalPages: number };

const getProductsPage = cached(
  async (where: Where, sort: string[], page: number): Promise<ProductsPage> => {
    const payload = await getPayload({ config });
    const result = await payload.find({
      collection: "products",
      where,
      sort,
      page,
      limit: CATALOG_PAGE_SIZE,
      depth: 1,
      select: PRODUCT_CARD_SELECT,
      populate: PRODUCT_CARD_POPULATE,
      ...AS_VISITOR,
    });
    return { products: result.docs.map(toProductCard), total: result.totalDocs, totalPages: result.totalPages };
  },
  // Картка показує бренд і тварин — їхні зміни теж скидають сторінку
  [TAGS.products, TAGS.brands, TAGS.animals],
  "catalog:products",
);

/** Легкі рядки (лише id зв'язків) для лічильників фільтрів і пошуку категорій з товарами */
const getFacetRows = cached(
  async (where: Where): Promise<FacetRow[]> => {
    const payload = await getPayload({ config });
    const { docs } = await payload.find({
      collection: "products",
      where,
      pagination: false,
      depth: 0,
      select: { brand: true, animals: true, category: true },
      ...AS_VISITOR,
    });
    const id = (v: unknown) => (typeof v === "number" ? v : typeof v === "object" && v && "id" in v ? Number(v.id) : null);
    return docs.map((p) => ({
      brand: id(p.brand),
      animals: (p.animals ?? []).flatMap((a) => id(a) ?? []),
      category: id(p.category),
    }));
  },
  // brand.slug / animals.slug у where — зміна slug бренду чи тварини теж впливає
  [TAGS.products, TAGS.brands, TAGS.animals],
  "catalog:facets",
);

export type CatalogScope = {
  /** Категорія сторінки (з нащадками); null — увесь каталог */
  category: CategoryNode | null;
  categoryIds: number[] | null;
  /** Сторінка тварини: тварина зафіксована, її фільтр прихований */
  animal: string | null;
};

export type CatalogData = ProductsPage & {
  page: number;
  brands: FacetOption[];
  /** Порожньо на сторінці тварини — фільтр «Тварина» там не показується */
  animals: FacetOption[];
  /** Чипи підкатегорій / плитки категорій тварини — лише гілки з опублікованими товарами */
  subcategories: CategoryNode[];
};

export async function getCatalogData(scope: CatalogScope, filters: CatalogFilters): Promise<CatalogData> {
  const effective: CatalogFilters = scope.animal ? { ...filters, animals: [scope.animal] } : filters;
  const base = { categoryIds: scope.categoryIds };

  // Гілки з товарами — без фільтрів користувача: чипи не мають зникати від вибору бренду
  const presenceWhere: Where = {
    and: [
      PUBLISHED,
      ...(scope.categoryIds ? [{ category: { in: scope.categoryIds } }] : []),
      ...(scope.animal ? [{ "animals.slug": { equals: scope.animal } }] : []),
    ],
  };

  const [tree, brandOptions, animalOptions, page, brandRows, animalRows, presenceRows] = await Promise.all([
    getCategoryTree(),
    getBrandOptions(),
    getAnimalOptions(),
    getProductsPage(buildProductsWhere(effective, base), catalogSort(filters.sort), filters.page),
    getFacetRows(buildProductsWhere(effective, { ...base, omit: "brand" })),
    scope.animal ? Promise.resolve([]) : getFacetRows(buildProductsWhere(effective, { ...base, omit: "animal" })),
    getFacetRows(presenceWhere),
  ]);

  return {
    ...page,
    page: filters.page,
    brands: brandFacet(brandRows, brandOptions, filters.brands),
    animals: scope.animal ? [] : animalFacet(animalRows, animalOptions, filters.animals),
    subcategories: childrenWithProducts(tree, scope.category?.id ?? null, presenceRows),
  };
}
