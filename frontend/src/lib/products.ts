
export type Locale = "en" | "vi";

export interface ProductTranslation {
  locale?: string;
  name?: string;
  slug?: string;
  shortDescription?: string | null;
  description?: string | null;
}

export interface Product {
  id: string;
  productId?: string;
  product?: {
    id: string;
    status?: string;
    featured?: boolean;
    coverMedia?: {
      url?: string;
      alt?: string | null;
    } | null;
  } | null;
  status?: string;
  featured?: boolean;
  coverMedia?: {
    url?: string;
    alt?: string | null;
  } | null;
  coverMediaId?: string | null;
  translations?: ProductTranslation[];
  translation?: ProductTranslation | null;
  name?: string;
  slug?: string;
  shortDescription?: string | null;
  description?: string | null;
}

const API_URL = (
  process.env.NEXT_PUBLIC_API_URL ||
  "http://localhost:3001/api/v1"
).replace(/\/+$/, "");

export function getApiUrl(): string {
  return API_URL;
}

export function getRealProductId(
  product: Product,
): string {
  return (
    product.productId ||
    product.product?.id ||
    product.id
  );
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
    name: translation?.name || product.name || "",
    slug: translation?.slug || product.slug || "",
    description:
      translation?.shortDescription ||
      product.shortDescription ||
      "",
  };
}

export function getProductImage(
  product: Product,
): string | null {
  const path =
    product.product?.coverMedia?.url ||
    product.coverMedia?.url;

  if (!path) return null;

  try {
    const url = new URL(path, API_URL);

    if (!["http:", "https:"].includes(url.protocol)) {
      return null;
    }

    return url.toString();
  } catch {
    return null;
  }
}

export async function fetchProducts(
  locale: Locale,
  signal?: AbortSignal,
): Promise<Product[]> {
  const response = await fetch(
    `${API_URL}/products?locale=${locale}`,
    {
      method: "GET",
      headers: {
        Accept: "application/json",
      },
      credentials: "omit",
      signal,
    },
  );

  if (!response.ok) {
    throw new Error(
      `Products API returned ${response.status}`,
    );
  }

  const payload: unknown = await response.json();

  if (Array.isArray(payload)) {
    return payload as Product[];
  }

  if (
    payload &&
    typeof payload === "object" &&
    "data" in payload &&
    Array.isArray(payload.data)
  ) {
    return payload.data as Product[];
  }

  throw new Error("Unexpected products API response");
}
