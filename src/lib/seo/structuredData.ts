// JSON-LD про сам магазин: організація й три точки в Запоріжжі (schema.org Organization / PetStore).
// Чисті функції: дані сайту → об'єкт розмітки. Порожнє поле — властивості нема, а не порожній рядок.
// Графік (openingHours) не пишемо: поле hours — вільний текст, структурованого графіка ще нема.

export const SHOP_NAME = "My Pets Shop";

type Absolute = (path: string) => string;

export type OrganizationSource = {
  /** Загальний телефон «+380…» з налаштувань сайту */
  phone: string | null;
  instagramUrl: string | null;
};

export type PetStoreSource = {
  id: string;
  address: string;
  /** Телефон магазину «+380…»; нема — загальний */
  phone: string | null;
  geo: { lat: number; lng: number } | null;
};

/** Один @id організації: PetStore посилаються на неї як на parentOrganization */
const organizationId = (absolute: Absolute) => absolute("/#organization");

/** Коротке посилання на організацію — для parentOrganization (на /about повного Organization нема) */
const organizationRef = (absolute: Absolute) => ({
  "@type": "Organization",
  "@id": organizationId(absolute),
  name: SHOP_NAME,
  url: absolute("/"),
});

export function organizationJsonLd({ phone, instagramUrl }: OrganizationSource, absolute: Absolute): Record<string, unknown> {
  return {
    "@context": "https://schema.org",
    ...organizationRef(absolute),
    logo: absolute("/icon-512.png"),
    ...(instagramUrl ? { sameAs: [instagramUrl] } : {}),
    ...(phone ? { telephone: phone } : {}),
  };
}

export function petStoreJsonLd(store: PetStoreSource, sitePhone: string | null, absolute: Absolute): Record<string, unknown> {
  const telephone = store.phone || sitePhone;
  return {
    "@context": "https://schema.org",
    "@type": "PetStore",
    "@id": absolute(`/#store-${store.id}`),
    name: `${SHOP_NAME} — ${store.address}`,
    url: absolute("/"),
    address: {
      "@type": "PostalAddress",
      streetAddress: store.address,
      addressLocality: "Запоріжжя",
      addressCountry: "UA",
    },
    ...(store.geo ? { geo: { "@type": "GeoCoordinates", latitude: store.geo.lat, longitude: store.geo.lng } } : {}),
    ...(telephone ? { telephone } : {}),
    parentOrganization: organizationRef(absolute),
  };
}
