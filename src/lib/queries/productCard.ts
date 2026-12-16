// Поля товару, потрібні картці (src/lib/productView.ts), — спільні для головної й каталогу.
// Без опису, складу й SEO: сітка тягне лише те, що показує.

export const PRODUCT_CARD_SELECT = {
  title: true,
  slug: true,
  sku: true,
  unit: true,
  priceKopiyky: true,
  oldPriceKopiyky: true,
  stockQuantity: true,
  minGrams: true,
  variants: true,
  badges: true,
  promoLabel: true,
  brand: true,
  images: true,
  animals: true,
  // Лише id: корінь і іконку бере toProductCard з кешованого дерева категорій (заглушка фото)
  category: true,
} as const;

// filename потрібен Payload, щоб зібрати url розміру фото
export const PRODUCT_CARD_POPULATE = {
  brands: { name: true },
  animals: { slug: true },
  // depth: 1 однаково підставить категорію — беремо найменше поле, потрібен лише її id
  categories: { slug: true },
  media: { alt: true, sizes: { card: { url: true, width: true, height: true, filename: true } } },
} as const;
