import { describe, expect, it } from "vitest";

import { organizationJsonLd, petStoreJsonLd } from "./structuredData";

const absolute = (path: string) => `https://mypets.example${path}`;

describe("organizationJsonLd", () => {
  it("усі поля: назва, адреса, логотип, Instagram, телефон", () => {
    expect(organizationJsonLd({ phone: "+380961793326", instagramUrl: "https://instagram.com/mypets" }, absolute)).toEqual({
      "@context": "https://schema.org",
      "@type": "Organization",
      "@id": "https://mypets.example/#organization",
      name: "My Pets Shop",
      url: "https://mypets.example/",
      logo: "https://mypets.example/icon-512.png",
      sameAs: ["https://instagram.com/mypets"],
      telephone: "+380961793326",
    });
  });

  it("без Instagram і телефону — без sameAs і telephone", () => {
    const ld = organizationJsonLd({ phone: null, instagramUrl: null }, absolute);
    expect(ld).not.toHaveProperty("sameAs");
    expect(ld).not.toHaveProperty("telephone");
  });
});

describe("petStoreJsonLd", () => {
  const store = { id: "3", address: "просп. Соборний, 150", phone: "+380671112233", geo: { lat: 47.84, lng: 35.13 } };

  it("усі поля: назва з адресою, PostalAddress Запоріжжя, geo, телефон магазину, parentOrganization", () => {
    expect(petStoreJsonLd(store, "+380961793326", absolute)).toEqual({
      "@context": "https://schema.org",
      "@type": "PetStore",
      "@id": "https://mypets.example/#store-3",
      name: "My Pets Shop — просп. Соборний, 150",
      url: "https://mypets.example/",
      address: {
        "@type": "PostalAddress",
        streetAddress: "просп. Соборний, 150",
        addressLocality: "Запоріжжя",
        addressCountry: "UA",
      },
      geo: { "@type": "GeoCoordinates", latitude: 47.84, longitude: 35.13 },
      telephone: "+380671112233",
      parentOrganization: {
        "@type": "Organization",
        "@id": "https://mypets.example/#organization",
        name: "My Pets Shop",
        url: "https://mypets.example/",
      },
    });
  });

  it("без координат — без geo; графіка (openingHours) нема ніколи", () => {
    const ld = petStoreJsonLd({ ...store, geo: null }, null, absolute);
    expect(ld).not.toHaveProperty("geo");
    expect(ld).not.toHaveProperty("openingHours");
  });

  it("без телефону магазину — загальний; без обох — без telephone", () => {
    expect(petStoreJsonLd({ ...store, phone: null }, "+380961793326", absolute).telephone).toBe("+380961793326");
    expect(petStoreJsonLd({ ...store, phone: null }, null, absolute)).not.toHaveProperty("telephone");
  });
});
