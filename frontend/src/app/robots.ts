import type { MetadataRoute } from "next";
import { siteOrigin } from "./seo-config";

export default function robots(): MetadataRoute.Robots {
  const origin = siteOrigin();
  const production = origin.hostname !== "localhost" && origin.protocol === "https:";
  return {
    rules: [{ userAgent: "*", ...(production
      ? { allow: "/", disallow: ["/admin", "/api", "/privacy", "/terms"] }
      : { disallow: "/" }) }],
    sitemap: production ? new URL("/sitemap.xml", origin).toString() : undefined,
    host: production ? origin.origin : undefined,
  };
}
