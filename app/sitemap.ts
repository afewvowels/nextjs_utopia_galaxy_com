import type { MetadataRoute } from "next";
import { getAllPages, wikiHref } from "@/lib/wiki";

const SITE = "https://utopiagalaxy.com";

// Served at /sitemap.xml. Wiki pages are picked up automatically, using each
// page's `updated` date from its front matter.
export default function sitemap(): MetadataRoute.Sitemap {
  const pages = getAllPages();
  const latest = pages.reduce<string | null>((a, p) => (p.updated && (!a || p.updated > a) ? p.updated : a), null);
  const lastModified = latest ? new Date(latest) : undefined;

  const site: MetadataRoute.Sitemap = [
    { url: `${SITE}/`, lastModified, changeFrequency: "weekly", priority: 1 },
    { url: `${SITE}/map`, lastModified, changeFrequency: "monthly", priority: 0.8 },
    { url: `${SITE}/about`, changeFrequency: "yearly", priority: 0.4 },
  ];

  const wiki: MetadataRoute.Sitemap = pages.map((p) => ({
    url: `${SITE}${wikiHref(p.slug)}`,
    lastModified: p.updated ? new Date(p.updated) : undefined,
    changeFrequency: "weekly",
    priority: p.slug === "index" ? 0.9 : 0.6,
  }));

  return [...site, ...wiki];
}
