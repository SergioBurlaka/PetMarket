import { describe, expect, it } from "vitest";

import { DEFAULT_OG_IMAGE, pageOpenGraph } from "./metadata";

describe("pageOpenGraph", () => {
  it("спільні поля сайту не губляться, коли сторінка задає свої", () => {
    expect(pageOpenGraph({ title: "Корм", description: "Опис", url: "/catalog/food" })).toEqual({
      siteName: "My Pets Shop",
      locale: "uk_UA",
      type: "website",
      title: "Корм",
      description: "Опис",
      url: "/catalog/food",
      images: [DEFAULT_OG_IMAGE],
    });
  });

  it("фото сторінки замість загальної картинки; null — загальна", () => {
    const photo = { url: "/api/media/file/a.jpg", width: 800, height: 800 };
    expect(pageOpenGraph({ image: photo }).images).toEqual([photo]);
    expect(pageOpenGraph({ image: null }).images).toEqual([DEFAULT_OG_IMAGE]);
  });
});
