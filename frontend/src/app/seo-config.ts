export function siteOrigin(): URL {
  const value = process.env.SITE_URL ?? process.env.NEXT_PUBLIC_SITE_URL;
  try {
    if (value) {
      const url = new URL(value);
      if (url.protocol === "https:" || url.protocol === "http:") {
        return new URL(url.origin);
      }
    }
  } catch { /* Invalid configuration; use local fallback. */ }
  return new URL("http://localhost:3000");
}
