
import { getApiUrl, type Locale } from "./products";

export type NewsItem = {
  id: string;
  newsId?: string;
  locale?: string;
  title?: string;
  slug?: string;
  excerpt?: string | null;
  content?: string | null;
  publishedAt?: string | null;
  coverMedia?: {
    url?: string;
    alt?: string | null;
  } | null;
  news?: {
    id?: string;
    coverMedia?: {
      url?: string;
      alt?: string | null;
    } | null;
    publishedAt?: string | null;
    status?: string;
  } | null;
};

function unwrap(value: unknown): unknown {
  if (
    value &&
    typeof value === "object" &&
    !Array.isArray(value) &&
    "data" in value
  ) {
    return value.data;
  }

  return value;
}

export async function fetchNews(
  locale: Locale,
  signal?: AbortSignal,
): Promise<NewsItem[]> {
  const response = await fetch(
    `${getApiUrl()}/news?locale=${locale}`,
    {
      signal,
      credentials: "omit",
      headers: {
        Accept: "application/json",
      },
    },
  );

  if (!response.ok) {
    throw new Error(
      `News API returned ${response.status}`,
    );
  }

  const result = unwrap(await response.json());

  if (!Array.isArray(result)) {
    throw new Error("Invalid news API response");
  }

  return result as NewsItem[];
}

export async function fetchNewsBySlug(
  slug: string,
  locale: Locale,
  signal?: AbortSignal,
): Promise<NewsItem> {
  const response = await fetch(
    `${getApiUrl()}/news/slug/${encodeURIComponent(slug)}?locale=${locale}`,
    {
      signal,
      credentials: "omit",
      headers: {
        Accept: "application/json",
      },
    },
  );

  if (!response.ok) {
    throw new Error(
      response.status === 404
        ? "Article not found."
        : `News API returned ${response.status}`,
    );
  }

  const result = unwrap(await response.json());

  if (
    !result ||
    typeof result !== "object" ||
    typeof (result as NewsItem).id !== "string"
  ) {
    throw new Error("Invalid article response");
  }

  return result as NewsItem;
}

export function getNewsImage(
  item: NewsItem,
): string | null {
  const path =
    item.news?.coverMedia?.url ??
    item.coverMedia?.url;

  if (!path) return null;

  try {
    const base = new URL(getApiUrl());
    const url = new URL(path, base.origin);

    if (
      !["http:", "https:"].includes(url.protocol)
    ) {
      return null;
    }

    return url.toString();
  } catch {
    return null;
  }
}
