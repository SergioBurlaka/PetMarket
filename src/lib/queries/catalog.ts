// Дані каталогу: товари сторінки, лічильники фільтрів, підкатегорії з товарами.
// Кешуються через src/lib/cache.ts (аргументи — частина ключа), скидаються хуками Payload.

import config from "@payload-config";
import { getPayload, type Where } from "payload";

import { cached, TAGS } from "@/lib/cache";
import { buildCategoryTree, type CategoryNode, type CategoryTree } from "@/lib/catalog/categoryTree";
import { animalFacet, brandFacet, childrenWithProducts, type FacetOption, type FacetRow, type Option } from "@/lib/catalog/facets";
import type { CatalogFilters } from "@/lib/catalog/params";
import { buildSkuIndex, type SkuIndex } from "@/lib/catalog/search";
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

async function loadProductsPage(where: Where, sort: string[], page: number): Promise<ProductsPage> {
  const payload = await getPayload({ config });
  const [result, tree] = await Promise.all([
    payload.find({
      collection: "products",
      where,
      sort,
      page,
      limit: CATALOG_PAGE_SIZE,
      depth: 1,
      select: PRODUCT_CARD_SELECT,
      populate: PRODUCT_CARD_POPULATE,
      ...AS_VISITOR,
    }),
    getCategoryTree(),
  ]);
  return { products: result.docs.map((p) => toProductCard(p, tree)), total: result.totalDocs, totalPages: result.totalPages };
}

/** Легкі рядки (лише id зв'язків) для лічильників фільтрів і пошуку категорій з товарами */
async function loadFacetRows(where: Where): Promise<FacetRow[]> {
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
}

// Картка показує бренд і тварин, а where фільтрує за brand.slug / animals.slug — тож зміни
// брендів і тварин теж скидають ці записи; іконка заглушки фото — з категорії (тег categories)
const PRODUCT_TAGS = [TAGS.products, TAGS.brands, TAGS.animals];
const cachedProductsPage = cached(loadProductsPage, [...PRODUCT_TAGS, TAGS.categories], "catalog:products");
const cachedFacetRows = cached(loadFacetRows, PRODUCT_TAGS, "catalog:facets");

/**
 * Ціна й пошуковий запит в URL — довільні: кешувати кожну комбінацію означало б безмежно рости
 * кешу на диску від простого перебору ?price_from=1..N чи ?q=…. Тож такі запити йдуть у БД
 * напряму, решта — з кешу (набір інших фільтрів скінченний: відомі тварини, бренди, сортування).
 */
const byCacheability = (filters: CatalogFilters) =>
  filters.priceFrom === null && filters.priceTo === null && filters.q === null
    ? { productsPage: cachedProductsPage, facetRows: cachedFacetRows }
    : { productsPage: loadProductsPage, facetRows: loadFacetRows };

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

  const { productsPage, facetRows } = byCacheability(filters);
  const [tree, brandOptions, animalOptions, page, brandRows, animalRows, presenceRows] = await Promise.all([
    getCategoryTree(),
    getBrandOptions(),
    getAnimalOptions(),
    productsPage(buildProductsWhere(effective, base), catalogSort(filters.sort), filters.page),
    facetRows(buildProductsWhere(effective, { ...base, omit: "brand" })),
    scope.animal ? Promise.resolve([]) : facetRows(buildProductsWhere(effective, { ...base, omit: "animal" })),
    // Без фільтрів користувача — завжди з кешу
    cachedFacetRows(presenceWhere),
  ]);

  return {
    ...page,
    page: filters.page,
    brands: brandFacet(brandRows, brandOptions, filters.brands),
    animals: scope.animal ? [] : animalFacet(animalRows, animalOptions, filters.animals),
    subcategories: childrenWithProducts(tree, scope.category?.id ?? null, presenceRows),
  };
}

/**
 * Артикули опублікованих товарів і фасувань → товар: точний артикул у пошуку відкриває товар.
 * Товарів сотні — індекс цілком у кеші дешевший за запит з нормалізацією артикула в SQL.
 */
export const getSkuIndex = cached(
  async (): Promise<SkuIndex> => {
    const payload = await getPayload({ config });
    const { docs } = await payload.find({
      collection: "products",
      where: PUBLISHED,
      pagination: false,
      depth: 0,
      select: { slug: true, sku: true, variants: { sku: true } },
      ...AS_VISITOR,
    });
    return buildSkuIndex(docs);
  },
  [TAGS.products],
  "catalog:sku-index",
);
