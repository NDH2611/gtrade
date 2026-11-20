import type { MetadataRoute } from "next";
import { siteOrigin } from "./seo-config";

export default function robots(): MetadataRoute.Robots {
  const site = siteOrigin();
  const configured = site.hostname !== "localhost";
  return {
    rules: [{ userAgent: "*", allow: configured ? "/" : undefined,
      disallow: configured ? ["/admin", "/api"] : "/" }],
    sitemap: configured ? new URL("/sitemap.xml", site).toString() : undefined,
    host: configured ? site.origin : undefined,
  };
}
