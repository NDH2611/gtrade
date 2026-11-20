"use client";

import { Suspense, useEffect } from "react";
import { usePathname } from "next/navigation";
import { getApiUrl } from "../lib/products";

type Page = "home" | "about" | "markets";
type Content = Record<string, unknown>;

type ImageTarget = {
  section: string;
  variable: string;
};

const targets: Record<Page, ImageTarget[]> = {
  home: [
    { section: "hero", variable: "--mila-home-hero-image" },
    { section: "markets", variable: "--mila-home-markets-image" },
    { section: "cta", variable: "--mila-home-cta-image" },
  ],
  about: [
    { section: "markets", variable: "--mila-about-markets-image" },
    { section: "cta", variable: "--mila-about-cta-image" },
  ],
  markets: [
    { section: "map", variable: "--mila-about-markets-image" },
    { section: "cta", variable: "--mila-about-cta-image" },
  ],
};

function asObject(value: unknown): Content | null {
  return value !== null && typeof value === "object" && !Array.isArray(value)
    ? value as Content
    : null;
}

function findSection(value: unknown, section: string): Content | null {
  if (Array.isArray(value)) {
    const found = value.find((entry) => asObject(entry)?.sectionKey === section);
    return asObject(found);
  }
  const data = asObject(value);
  if (!data) return null;
  if (data.sectionKey === section) return data;
  if (data[section]) return asObject(data[section]);
  if (data.sections) return findSection(data.sections, section);
  if (data.data) return findSection(data.data, section);
  return null;
}

function publishedContent(record: Content | null): Content | null {
  if (!record) return null;
  const candidates = [record.publishedContent, record.published, record.content];
  for (const candidate of candidates) {
    const direct = asObject(candidate);
    if (!direct) continue;
    if (typeof direct.backgroundImage === "string") return direct;
    const nested = asObject(direct.content);
    if (nested && typeof nested.backgroundImage === "string") return nested;
  }
  // Public CMS responses sometimes expose the published fields directly.
  return typeof record.backgroundImage === "string" ? record : null;
}

function imageUrl(value: unknown): string | null {
  if (typeof value !== "string") return null;
  if (!/^\/(?:uploads|images)\/[a-zA-Z0-9/_-]+\.(?:png|jpg|jpeg|webp)$/i.test(value)) {
    return null;
  }
  const origin = value.startsWith("/uploads/") ? getApiUrl() : window.location.origin;
  const url = new URL(value, origin);
  if (!/^https?:$/.test(url.protocol)) return null;
  // Strict path validation above prevents quotes, backslashes or CSS injection.
  return `url("${url.href}")`;
}

function BackgroundSync() {
  const pathname = usePathname();
  const page: Page | null = pathname === "/" ? "home" :
    pathname === "/about" ? "about" : pathname === "/markets" ? "markets" : null;

  useEffect(() => {
    if (!page) return;
    const activePage = page;
    const controller = new AbortController();
    const root = document.documentElement;
    const variables = targets[activePage].map((target) => target.variable);
    for (const variable of variables) root.style.removeProperty(variable);
    root.removeAttribute("data-mila-cms-hero");

    async function update() {
      try {
        const response = await fetch(`${getApiUrl()}/site-content/${activePage}?locale=en`, {
          credentials: "omit",
          cache: "no-store",
          signal: controller.signal,
        });
        if (!response.ok) return;
        const data: unknown = await response.json();
        if (controller.signal.aborted) return;

        for (const target of targets[activePage]) {
          const content = publishedContent(findSection(data, target.section));
          const value = imageUrl(content?.backgroundImage);
          if (!value) continue;
          root.style.setProperty(target.variable, value);
          if (activePage === "home" && target.section === "hero") {
            root.setAttribute("data-mila-cms-hero", "true");
          }
        }
      } catch {
        // CMS is optional: existing Figma background images remain the fallback.
      }
    }

    void update();
    return () => {
      controller.abort();
      for (const variable of variables) root.style.removeProperty(variable);
      root.removeAttribute("data-mila-cms-hero");
    };
  }, [page]);

  return null;
}

export default function CmsBackgrounds() {
  return <Suspense fallback={null}><BackgroundSync /></Suspense>;
}
