
export type Locale = "en" | "vi";

export interface Product {
  id: string;
  status?: string;
  featured?: boolean;
  coverMedia?: {
    url?: string;
    alt?: string | null;
  } | null;
  translations?: Array<{
    locale?: string;
    name?: string;
    slug?: string;
    shortDescription?: string;
  }>;
  translation?: {
    locale?: string;
    name?: string;
    slug?: string;
    shortDescription?: string;
  };
  name?: string;
  slug?: string;
  shortDescription?: string;
}

const API_URL = (
  process.env.NEXT_PUBLIC_API_URL ??
  "http://localhost:3001/api/v1"
).replace(/\/$/, "");

export function getApiUrl() {
  return API_URL;
}

export async function fetchProducts(
  locale: Locale,
  signal?: AbortSignal,
): Promise<Product[]> {
  const response = await fetch(
    `${API_URL}/products?locale=${locale}`,
    {
      method: "GET",
      credentials: "omit",
      headers: {
        Accept: "application/json",
      },
      signal,
    },
  );

  if (!response.ok) {
    throw new Error(
      `Failed to load products (${response.status})`,
    );
  }

  const data: unknown = await response.json();

  if (Array.isArray(data)) {
    return data as Product[];
  }

  if (
    typeof data === "object" &&
    data !== null &&
    "data" in data &&
    Array.isArray(data.data)
  ) {
    return data.data as Product[];
  }

  throw new Error("Unexpected products API response");
}

export function getProductTranslation(
  product: Product,
  locale: Locale,
) {
  const translation =
    product.translations?.find(
      (item) => item.locale === locale,
    ) ??
    product.translation ??
    product.translations?.[0];

  return {
    name: translation?.name ?? product.name ?? "",
    slug: translation?.slug ?? product.slug ?? "",
    description:
      translation?.shortDescription ??
      product.shortDescription ??
      "",
  };
}

export function getProductImage(
  product: Product,
): string | null {
  const url = product.coverMedia?.url;

  if (!url) return null;

  if (/^https?:\/\//i.test(url)) {
    return url;
  }

  try {
    return new URL(url, API_URL).toString();
  } catch {
    return null;
  }
}
