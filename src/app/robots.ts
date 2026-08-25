import type { MetadataRoute } from "next";
import { brand } from "@/lib/brand";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      // Order pages carry a customer's address behind an unguessable id, and
      // the admin board is the order book. Neither belongs in an index.
      disallow: ["/api/", "/admin", "/checkout", "/order/"],
    },
    sitemap: `${brand.url}/sitemap.xml`,
  };
}
