import type { MetadataRoute } from "next";

const base = process.env.BETTER_AUTH_URL ?? "http://localhost:3000";

export default function robots(): MetadataRoute.Robots {
  return {
    // Private pages and API routes give no value in search results.
    rules: { userAgent: "*", allow: "/", disallow: ["/api/", "/ja/me", "/en/me", "/ja/admin", "/en/admin", "/ja/login", "/en/login"] },
    sitemap: `${base}/sitemap.xml`,
  };
}
