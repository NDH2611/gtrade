import type { MetadataRoute } from "next";
import { siteOrigin } from "./seo-config";

const publicPages = ["/", "/about", "/products", "/markets", "/news", "/contact"];

export default function sitemap(): MetadataRoute.Sitemap {
  const site = siteOrigin();
  return publicPages.map((path) => ({
    url: new URL(path, site).toString(),
    changeFrequency: path === "/news" || path === "/products" ? "weekly" : "monthly",
    priority: path === "/" ? 1 : 0.7,
  }));
}
