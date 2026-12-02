import type { MetadataRoute } from "next";

// Пошуковикам — увесь магазин, крім адмінки й службового проксі Нової Пошти
export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/admin", "/np/"] },
  };
}
