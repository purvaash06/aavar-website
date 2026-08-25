import type { MetadataRoute } from "next";
import { products } from "@/data/catalogue";
import { policies } from "@/data/policies";
import { brand } from "@/lib/brand";

export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date();
  const at = (path: string) => `${brand.url}${path}`;

  return [
    { url: at("/"), lastModified: now, changeFrequency: "hourly", priority: 1 },
    { url: at("/drop/001"), lastModified: now, changeFrequency: "hourly", priority: 0.9 },
    { url: at("/lookbook"), lastModified: now, changeFrequency: "weekly", priority: 0.7 },
    { url: at("/story"), lastModified: now, changeFrequency: "monthly", priority: 0.7 },
    { url: at("/waitlist"), lastModified: now, changeFrequency: "weekly", priority: 0.6 },
    { url: at("/size-guide"), lastModified: now, changeFrequency: "monthly", priority: 0.4 },
    { url: at("/contact"), lastModified: now, changeFrequency: "monthly", priority: 0.4 },

    ...products.map((p) => ({
      url: at(`/product/${p.slug}`),
      lastModified: now,
      changeFrequency: "daily" as const,
      priority: 0.8,
    })),

    ...policies.map((p) => ({
      url: at(`/policies/${p.slug}`),
      lastModified: now,
      changeFrequency: "yearly" as const,
      priority: 0.3,
    })),
  ];
}
