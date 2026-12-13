import { siteUrl } from "@/lib/discovery-seo";
import { SUPPORTED_LOCALES } from "@sapargo/i18n";
import { FEATURED_DESTINATIONS } from "@sapargo/shared";
import type { MetadataRoute } from "next";

export default function sitemap(): MetadataRoute.Sitemap {
  const baseUrl = siteUrl;
  const now = new Date();
  const entries: MetadataRoute.Sitemap = [];

  for (const locale of SUPPORTED_LOCALES) {
    for (const route of ["tours","airport-transfer","car-rental","transport","guides"]) {
      entries.push({url: `${baseUrl}/${locale}/${route}`, changeFrequency:"daily",priority:0.85});
    }
    entries.push(
      { url: `${baseUrl}/${locale}`, lastModified: now, changeFrequency: "daily", priority: 1.0 },
      {
        url: `${baseUrl}/${locale}/offline-kit`,
        lastModified: now,
        changeFrequency: "weekly",
        priority: 0.9,
      },
      {
        url: `${baseUrl}/${locale}/border-permit`,
        lastModified: now,
        changeFrequency: "weekly",
        priority: 0.95,
      },
      {
        url: `${baseUrl}/${locale}/shared-4x4`,
        lastModified: now,
        changeFrequency: "daily",
        priority: 0.95,
      },
      {
        url: `${baseUrl}/${locale}/stays`,
        lastModified: now,
        changeFrequency: "daily",
        priority: 0.95,
      },
      {
        url: `${baseUrl}/${locale}/planner`,
        lastModified: now,
        changeFrequency: "weekly",
        priority: 0.95,
      },
      {
        url: `${baseUrl}/${locale}/winter`,
        lastModified: now,
        changeFrequency: "weekly",
        priority: 0.9,
      },
      {
        url: `${baseUrl}/${locale}/central-asia`,
        lastModified: now,
        changeFrequency: "weekly",
        priority: 0.9,
      },
      {
        url: `${baseUrl}/${locale}/partner`,
        lastModified: now,
        changeFrequency: "monthly",
        priority: 0.75,
      },
      {
        url: `${baseUrl}/${locale}/legal`,
        lastModified: now,
        changeFrequency: "monthly",
        priority: 0.5,
      },
    );

    for (const dest of FEATURED_DESTINATIONS) {
      entries.push({
        url: `${baseUrl}/${locale}/destinations/${dest.slug}`,
        lastModified: now,
        changeFrequency: "weekly",
        priority: 0.85,
      });
    }
  }

  return entries;
}
