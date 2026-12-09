import type { MetadataRoute } from "next";
import { getSiteUrl } from "@/lib/contact";
import { getPublishedItemSlugsForSitemap } from "@/lib/public-data";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = getSiteUrl();

  const staticEntries: MetadataRoute.Sitemap = [
    {
      url: `${baseUrl}/`,
      changeFrequency: "daily",
      priority: 1,
    },
    {
      url: `${baseUrl}/items`,
      changeFrequency: "daily",
      priority: 0.9,
    },
    {
      url: `${baseUrl}/contact`,
      changeFrequency: "monthly",
      priority: 0.7,
    },
  ];

  try {
    const items = await getPublishedItemSlugsForSitemap();
    const itemEntries: MetadataRoute.Sitemap = items.map((item) => ({
      url: `${baseUrl}/items/${item.slug}`,
      lastModified: item.updatedAt,
      changeFrequency: "weekly",
      priority: 0.8,
    }));
    return [...staticEntries, ...itemEntries];
  } catch {
    return staticEntries;
  }
}
