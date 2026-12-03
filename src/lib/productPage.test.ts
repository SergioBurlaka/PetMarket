import { describe, expect, it } from "vitest";

import {
  galleryImages,
  hasRichText,
  pickSimilar,
  type ProductPageSource,
  productJsonLd,
  productSale,
  productSeo,
  selectPack,
  toProductPage,
} from "./productPage";

const base: ProductPageSource = {
  id: 7,
  title: "Сухий корм для котів",
  slug: "sukhyi-korm",
  sku: "PM-0007",
  unit: "piece",
  priceKopiyky: 12950,
  oldPriceKopiyky: null,
  stockQuantity: 3,
  minGrams: null,
  stepGrams: null,
  variants: null,
  badges: null,
  promoLabel: null,
  description: null,
  composition: null,
  seo: {},
  brand: { name: "Optimeal", slug: "optimeal" },
  category: 4,
  images: null,
};

const packs: ProductPageSource["variants"] = [
  { label: "400 г", sku: "A-400", priceKopiyky: 25500, oldPriceKopiyky: 29900, stockQuantity: 0, packAmount: 400, packUnit: "g" },
  { label: "2 кг", sku: "A-2000", priceKopiyky: 68900, oldPriceKopiyky: 50000, stockQuantity: 4, packAmount: 2000, packUnit: "g" },
  { label: "3,8 л", sku: "A-38", priceKopiyky: 24900, stockQuantity: 0, packAmount: null, packUnit: "ml" },
];

const lexical = (text: string) => ({
  root: {
    type: "root",
    direction: null,
    format: "" as const,
    indent: 0,
    version: 1,
    children: [{ type: "paragraph", version: 1, children: text ? [{ type: "text", version: 1, text }] : [] }],
  },
});

describe("productSale", () => {
  it("поштучно", () => {
    expect(productSale(base)).toEqual({ kind: "piece", sku: "PM-0007", priceKopiyky: 12950, oldPriceKopiyky: null, inStock: true });
  });

  it("фасування: стара ціна лише якщо більша, наявність і ціна за кг кожного", () => {
    const sale = productSale({ ...base, variants: packs });
    expect(sale.kind).toBe("packs");
    if (sale.kind !== "packs") return;
    expect(sale.packs[0]).toEqual({
      sku: "A-400",
      label: "400 г",
      priceKopiyky: 25500,
      oldPriceKopiyky: 29900,
      inStock: false,
      unitPrice: { kopiyky: 63750, per: "кг" },
    });
    expect(sale.packs[1].oldPriceKopiyky).toBeNull();
    expect(sale.packs[1].unitPrice).toEqual({ kopiyky: 34450, per: "кг" });
    // Обсяг не задано — ціну за одиницю не показуємо
    expect(sale.packs[2].unitPrice).toBeNull();
  });

  it("на вагу: мінімум і крок за замовчуванням — 100 г і 10 г", () => {
    const sale = productSale({ ...base, unit: "kg", priceKopiyky: 21900, stockQuantity: 5000 });
    expect(sale).toMatchObject({ kind: "weight", priceKopiyky: 21900, minGrams: 50, stepGrams: 10, inStock: true });
  });

  it("на вагу: залишку менше за мінімум — під замовлення", () => {
    const sale = productSale({ ...base, unit: "kg", stockQuantity: 150, minGrams: 200, stepGrams: 50 });
    expect(sale).toMatchObject({ kind: "weight", minGrams: 200, stepGrams: 50, inStock: false });
  });
});

describe("selectPack", () => {
  const sale = productSale({ ...base, variants: packs });
  const list = sale.kind === "packs" ? sale.packs : [];

  it("з ?pack, якщо таке фасування є", () => {
    expect(selectPack(list, "A-38").sku).toBe("A-38");
  });

  it("інакше — перше із залишком", () => {
    expect(selectPack(list, null).sku).toBe("A-2000");
    expect(selectPack(list, "unknown").sku).toBe("A-2000");
  });

  it("усі без залишку — перше", () => {
    expect(selectPack(list.map((p) => ({ ...p, inStock: false }))).sku).toBe("A-400");
  });
});

describe("galleryImages", () => {
  it("full і thumbnail, з запасним card; без розмірів — пропуск", () => {
    const size = (url: string) => ({ url, width: 100, height: 100 });
    const images = galleryImages(
      [
        { alt: "Пачка", sizes: { full: size("/f.webp"), thumbnail: size("/t.webp"), card: size("/c.webp") } },
        { alt: "", sizes: { card: size("/c2.webp") } },
        { alt: "Без розмірів", sizes: {} },
        5,
      ],
      "Корм",
    );
    expect(images).toEqual([
      { alt: "Пачка", full: size("/f.webp"), thumb: size("/t.webp") },
      { alt: "Корм", full: size("/c2.webp"), thumb: size("/c2.webp") },
    ]);
  });
});

describe("hasRichText", () => {
  it("порожній редактор — без тексту", () => {
    expect(hasRichText(null)).toBe(false);
    expect(hasRichText(lexical(""))).toBe(false);
    expect(hasRichText(lexical("   "))).toBe(false);
    expect(hasRichText(lexical("Опис"))).toBe(true);
  });
});

describe("toProductPage", () => {
  it("бренд з посиланням на каталог, категорія — id, порожні поля — null", () => {
    const view = toProductPage({ ...base, description: lexical(""), composition: "  " });
    expect(view.brand).toEqual({ name: "Optimeal", href: "/catalog?brand=optimeal" });
    expect(view.categoryId).toBe(4);
    expect(view.animalIds).toEqual([]);
    expect(toProductPage({ ...base, animals: [2, { id: 5 }, null as unknown as number] }).animalIds).toEqual([2, 5]);
    expect(view.href).toBe("/product/sukhyi-korm");
    expect(view.description).toBeNull();
    expect(view.composition).toBeNull();
  });

  it("бейдж — як у картці", () => {
    expect(toProductPage({ ...base, unit: "kg" }).badge).toEqual({ kind: "weight", label: "На вагу" });
  });
});

describe("productSeo", () => {
  it("шаблон з брендом і ціною", () => {
    const seo = productSeo(toProductPage({ ...base, variants: packs }));
    expect(seo.title).toBe("Сухий корм для котів — купити в Запоріжжі | My Pets Shop");
    expect(seo.description).toContain("Сухий корм для котів Optimeal за ціною від 249 ₴");
  });

  it("поля SEO мають пріоритет", () => {
    const seo = productSeo(toProductPage({ ...base, seo: { title: "Свій заголовок", description: "Свій опис" } }));
    expect(seo).toEqual({ title: "Свій заголовок", description: "Свій опис" });
  });
});

describe("productJsonLd", () => {
  const abs = (path: string) => `https://shop.test${path}`;

  it("фасування — AggregateOffer з межами цін; хоч одне в наявності — InStock", () => {
    const ld = productJsonLd(toProductPage({ ...base, variants: packs }), abs);
    expect(ld).toMatchObject({
      "@type": "Product",
      sku: "PM-0007",
      brand: { "@type": "Brand", name: "Optimeal" },
      offers: {
        "@type": "AggregateOffer",
        priceCurrency: "UAH",
        lowPrice: "249.00",
        highPrice: "689.00",
        offerCount: 3,
        availability: "https://schema.org/InStock",
        url: "https://shop.test/product/sukhyi-korm",
      },
    });
  });

  it("поштучно без залишку — Offer, PreOrder", () => {
    const ld = productJsonLd(toProductPage({ ...base, stockQuantity: 0 }), abs);
    expect(ld.offers).toMatchObject({ "@type": "Offer", price: "129.50", availability: "https://schema.org/PreOrder" });
    // Без фото поля image немає зовсім (порожній масив — помилка для Rich Results)
    expect(ld).not.toHaveProperty("image");
  });

  it("поштучно із залишком — Offer, InStock, ціна в гривнях, url — canonical без ?pack", () => {
    const ld = productJsonLd(toProductPage(base), abs);
    expect(ld.offers).toEqual({
      "@type": "Offer",
      priceCurrency: "UAH",
      price: "129.50",
      availability: "https://schema.org/InStock",
      url: "https://shop.test/product/sukhyi-korm",
    });
  });

  it("фасування без залишку в жодному — PreOrder (OutOfStock не буває: замовити можна будь-що)", () => {
    const outOfStock = packs!.map((p) => ({ ...p, stockQuantity: 0 }));
    const ld = productJsonLd(toProductPage({ ...base, variants: outOfStock }), abs);
    expect(ld.offers).toMatchObject({ "@type": "AggregateOffer", availability: "https://schema.org/PreOrder" });
  });

  it("на вагу — Offer з ціною за 1 кг (UnitPriceSpecification, KGM); наявність — від мінімальної ваги", () => {
    const weight = { ...base, unit: "kg" as const, priceKopiyky: 9900, stockQuantity: 50, minGrams: null, stepGrams: 10 };
    expect(productJsonLd(toProductPage(weight), abs).offers).toEqual({
      "@type": "Offer",
      priceCurrency: "UAH",
      price: "99.00",
      availability: "https://schema.org/InStock",
      url: "https://shop.test/product/sukhyi-korm",
      priceSpecification: {
        "@type": "UnitPriceSpecification",
        price: "99.00",
        priceCurrency: "UAH",
        referenceQuantity: { "@type": "QuantitativeValue", value: 1, unitCode: "KGM" },
      },
    });
    // Менше за мінімум (50 г) — під замовлення
    expect(productJsonLd(toProductPage({ ...weight, stockQuantity: 40 }), abs).offers).toMatchObject({
      availability: "https://schema.org/PreOrder",
    });
  });
});

describe("pickSimilar", () => {
  const items = (...ids: string[]) => ids.map((id) => ({ id }));

  it("з тієї ж категорії, без поточного, не більше 5", () => {
    expect(pickSimilar(items("1", "2", "3", "4", "5", "6", "7"), [], "2").map((p) => p.id)).toEqual(["1", "3", "4", "5", "6"]);
  });

  it("менше 3 — доповнює з батьківської без повторів", () => {
    expect(pickSimilar(items("1", "2"), items("2", "1", "8", "9"), "1").map((p) => p.id)).toEqual(["2", "8", "9"]);
  });

  it("нема нічого — порожньо", () => {
    expect(pickSimilar([], [], "1")).toEqual([]);
  });
});
