import type { MetadataRoute } from "next";
import { news, pages } from "@/content/site";
import { siteUrl } from "@/lib/seo";

export default function sitemap(): MetadataRoute.Sitemap {
  const paths = Object.values(pages).map((p) => p.path).filter((p) => p !== "/news" || news.length > 0);
  return ["", ...paths].map((p) => ({ url: siteUrl + p }));
}
