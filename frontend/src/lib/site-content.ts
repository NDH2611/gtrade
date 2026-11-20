
"use client";

import { useEffect, useState } from "react";
import { getApiUrl } from "./products";

export type SitePage = "home" | "about" | "markets" | "contact" | "products" | "news" | "footer";
export type SiteLocale = "en" | "vi";

export type CmsSection = Record<string, unknown>;
export type CmsSections = Record<string, CmsSection>;

type PublishedResponse = {
  pageKey: string;
  locale: SiteLocale;
  sections: CmsSections;
};

function isObject(
  value: unknown,
): value is Record<string, unknown> {
  return (
    value !== null &&
    typeof value === "object" &&
    !Array.isArray(value)
  );
}

export function cmsText(
  sections: CmsSections,
  section: string,
  field: string,
  fallback: string,
): string {
  const value = sections[section]?.[field];

  return typeof value === "string"
    ? value
    : fallback;
}

export function cmsHref(
  value: string,
  fallback: string,
): string {
  return /^\/(?!\/)[a-zA-Z0-9/_?=&%-]*$/.test(value)
    ? value
    : fallback;
}

export function usePublishedSections(
  page: SitePage,
  locale: SiteLocale = "en",
): CmsSections {
  const [state, setState] = useState<{
    key: string;
    sections: CmsSections;
  }>({
    key: "",
    sections: {},
  });

  const key = `${page}:${locale}`;

  useEffect(() => {
    const controller = new AbortController();

    async function load() {
      try {
        const response = await fetch(
          `${getApiUrl()}/site-content/${page}?locale=${locale}`,
          {
            method: "GET",
            credentials: "omit",
            cache: "no-store",
            headers: {
              Accept: "application/json",
            },
            signal: controller.signal,
          },
        );

        if (!response.ok) return;

        const result: PublishedResponse =
          await response.json();

        if (
          controller.signal.aborted ||
          result.pageKey !== page ||
          result.locale !== locale ||
          !isObject(result.sections)
        ) {
          return;
        }

        const validSections: CmsSections = {};

        for (const [name, content] of Object.entries(
          result.sections,
        )) {
          if (isObject(content)) {
            validSections[name] = content;
          }
        }

        setState({
          key,
          sections: validSections,
        });
      } catch {
        // Keep default public content if the API
        // is temporarily unavailable.
      }
    }

    void load();

    return () => controller.abort();
  }, [page, locale, key]);

  return state.key === key ? state.sections : {};
}
