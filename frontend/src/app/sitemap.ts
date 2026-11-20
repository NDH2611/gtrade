import type { MetadataRoute } from "next";
import { connection } from "next/server";
import { siteOrigin } from "./seo-config";

// Cache Components (Next 16): use connection() instead of unsupported
// route-segment `dynamic` config so this sitemap reads published records per request.

type Entry = Record<string, unknown>;
const pages = ["/", "/about", "/products", "/markets", "/news", "/contact"];

function objects(value: unknown): Entry[] {
  if (Array.isArray(value)) return value.filter(isObject);
  if (isObject(value) && Array.isArray(value.data)) return value.data.filter(isObject);
  return [];
}
function isObject(value: unknown): value is Entry {
  return !!value && typeof value === "object" && !Array.isArray(value);
}
function safeSlug(value: unknown): string | null {
  if (typeof value !== "string" || !value || value.length > 180) return null;
  // Slugs used in actual app paths; never let data supply additional path/query segments.
  if (value === "." || value === ".." || !/^[a-zA-Z0-9][a-zA-Z0-9_-]*$/.test(value)) return null;
  return value;
}
function itemSlugs(item: Entry, locale: string): string[] {
  const found: string[] = [];
  const add = (value: unknown) => {
    const slug = safeSlug(value);
    if (slug && !found.includes(slug)) found.push(slug);
  };
  // Products/news APIs may return either localized translations or nested entities.
  if (!item.locale || item.locale === locale) add(item.slug);
  if (Array.isArray(item.translations)) {
    for (const t of item.translations) {
      if (isObject(t) && t.locale === locale) add(t.slug);
    }
  }
  if (isObject(item.translation) && (!item.translation.locale || item.translation.locale === locale)) {
    add(item.translation.slug);
  }
  return found;
}

async function publishedSlugs(kind: "products" | "news", locale: "en" | "vi"): Promise<string[]> {
  const base = process.env.API_INTERNAL_URL || process.env.NEXT_PUBLIC_API_URL;
  if (!base) {
    console.warn(`[sitemap] API URL not configured; ${kind}/${locale} omitted`);
    return [];
  }
  try {
    const url = new URL(`${base.replace(/\/$/, "")}/${kind}`);
    url.searchParams.set("locale", locale);
    const response = await fetch(url, { cache: "no-store", signal: AbortSignal.timeout(6500) });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const result: unknown = await response.json();
    const slugs = new Set<string>();
    for (const item of objects(result)) {
      // Public API is already Published-only; also defensively filter if status is included.
      const status = item.status ?? (isObject(item.product) ? item.product.status : undefined) ??
        (isObject(item.news) ? item.news.status : undefined);
      if (typeof status === "string" && status.toUpperCase() !== "PUBLISHED") continue;
      for (const slug of itemSlugs(item, locale)) slugs.add(slug);
    }
    return [...slugs].slice(0, 10000);
  } catch (error) {
    console.error(`[sitemap] ${kind}/${locale} unavailable:`, error);
    return [];
  }
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  await connection();
  const site = siteOrigin();
  const entries: MetadataRoute.Sitemap = pages.map((path) => ({
    url: new URL(path, site).toString(),
    changeFrequency: path === "/news" || path === "/products" ? "weekly" : "monthly",
    priority: path === "/" ? 1 : 0.7,
  }));
  if (site.hostname === "localhost") return entries;

  // Locale currently uses ?locale= rather than /vi/ and /en/ routes.
  // Keep both distinct indexed URLs only after canonical/hreflang for query URLs is verified.
  const records = await Promise.all([
    publishedSlugs("products", "en"), publishedSlugs("news", "en"),
  ]);
  for (const [i, kind] of (["products", "news"] as const).entries()) {
    for (const slug of records[i]) {
      entries.push({ url: new URL(`/${kind}/${encodeURIComponent(slug)}`, site).toString(),
        changeFrequency: kind === "news" ? "weekly" : "monthly", priority: 0.6 });
    }
  }
  return entries;
}
