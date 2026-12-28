import type { MetadataRoute } from "next";

// Served at /robots.txt: lets search engines in and points them at the sitemap.
export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/" },
    sitemap: "https://utopiagalaxy.com/sitemap.xml",
    host: "https://utopiagalaxy.com",
  };
}
