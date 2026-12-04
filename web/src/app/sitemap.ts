import type { MetadataRoute } from "next";
import { cacheLife } from "next/cache";
import { listSeries } from "@/lib/queries";

const base = process.env.BETTER_AUTH_URL ?? "http://localhost:3000";

// One entry for each page in Japanese, with the English page as its alternate (and the reverse).
function both(path: string, extra: Partial<MetadataRoute.Sitemap[number]> = {}): MetadataRoute.Sitemap {
  const languages = { ja: `${base}/ja${path}`, en: `${base}/en${path}` };
  return (["ja", "en"] as const).map((l) => ({ url: languages[l], alternates: { languages }, ...extra }));
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  "use cache";
  cacheLife("hours");
  const series = await listSeries().catch((err) => {
    // A build without a database lists only the static pages. The cache fills the series in later.
    if (process.env.NEXT_PHASE !== "phase-production-build") throw err;
    return [];
  });
  return [
    ...both("", { changeFrequency: "daily", priority: 1 }),
    ...series.flatMap((s) => [
      ...both(`/s/${s.slug}`, { changeFrequency: "daily", priority: 0.8 }),
      ...both(`/record/${s.slug}`, { changeFrequency: "weekly", priority: 0.4 }),
    ]),
    ...both("/fund", { changeFrequency: "daily", priority: 0.7 }),
    ...both("/legal", { changeFrequency: "yearly", priority: 0.1 }),
  ];
}
