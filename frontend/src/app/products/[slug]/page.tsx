
"use client";

import Image from "next/image";
import Link from "next/link";
import {
  Suspense,
  useEffect,
  useState,
} from "react";
import {
  useParams,
  useRouter,
  useSearchParams,
} from "next/navigation";

import {
  getApiUrl,
  getProductImage,
  getProductTranslation,
  type Locale,
  type Product,
  type ProductTranslation,
} from "../../../lib/products";

import styles from "./detail.module.css";

type DetailTranslation = ProductTranslation & {
  specifications?: unknown;
  features?: unknown;
  applications?: unknown;
};

type DetailProduct = Product & {
  specifications?: unknown;
  features?: unknown;
  applications?: unknown;
};

type DetailItem = {
  label: string;
  value: string;
};

type ProductState = {
  key: string;
  product: DetailProduct | null;
  error: string;
};

const copy = {
  en: {
    home: "Home",
    products: "Products",
    about: "About",
    markets: "Markets",
    contact: "Contact",
    touch: "Get in touch",
    eyebrow: "OUR PRODUCTS",
    back: "Back to products",
    specifications: "Specifications",
    features: "Key Features",
    applications: "Applications",
    inquiry: "Interested in this product?",
    inquiryText:
      "Contact MILA GLOBAL to discuss product details, availability and business opportunities.",
    inquiryButton: "Contact us",
    loading: "Loading product...",
    missing: "Product not found",
    missingText:
      "This product is unavailable or the link is incorrect.",
    error: "Unable to load product",
    retry: "Try again",
    noImage: "MILA GLOBAL",
  },
  vi: {
    home: "Trang chủ",
    products: "Sản phẩm",
    about: "Giới thiệu",
    markets: "Thị trường",
    contact: "Liên hệ",
    touch: "Liên hệ ngay",
    eyebrow: "SẢN PHẨM",
    back: "Quay lại sản phẩm",
    specifications: "Thông số kỹ thuật",
    features: "Đặc điểm nổi bật",
    applications: "Ứng dụng",
    inquiry: "Quan tâm đến sản phẩm này?",
    inquiryText:
      "Liên hệ MILA GLOBAL để trao đổi về thông tin sản phẩm, tình trạng cung cấp và cơ hội hợp tác.",
    inquiryButton: "Liên hệ ngay",
    loading: "Đang tải sản phẩm...",
    missing: "Không tìm thấy sản phẩm",
    missingText:
      "Sản phẩm không khả dụng hoặc đường dẫn không chính xác.",
    error: "Không thể tải sản phẩm",
    retry: "Thử lại",
    noImage: "MILA GLOBAL",
  },
};

function Brand() {
  return (
    <Link
      href="/"
      className={styles.brand}
      aria-label="MILA GLOBAL Home"
    >
      <svg
        className={styles.brandIcon}
        viewBox="0 0 110 90"
        fill="currentColor"
        aria-hidden="true"
      >
        <path d="M0 86C28 83 41 66 44 40L46 27L58 18V55C58 72 47 83 29 86Z" />
        <path d="M32 86C55 81 63 65 64 43V14L77 5V61C77 73 81 81 91 86Z" />
        <path d="M66 86C77 81 82 71 82 55V2L96 0V63C96 74 101 82 110 86Z" />
      </svg>

      <span className={styles.brandWords}>
        <strong>MILA</strong>
        <small>GLOBAL</small>
      </span>
    </Link>
  );
}

function valueToText(value: unknown): string {
  if (typeof value === "string") {
    return value.trim();
  }

  if (
    typeof value === "number" ||
    typeof value === "boolean"
  ) {
    return String(value);
  }

  if (Array.isArray(value)) {
    return value
      .map(valueToText)
      .filter(Boolean)
      .join(", ");
  }

  if (value && typeof value === "object") {
    const object = value as Record<string, unknown>;

    for (const key of [
      "description",
      "value",
      "text",
      "name",
      "title",
    ]) {
      if (key in object) {
        return valueToText(object[key]);
      }
    }

    return Object.entries(object)
      .map(([key, item]) => {
        const text = valueToText(item);

        return text ? `${key}: ${text}` : "";
      })
      .filter(Boolean)
      .join(", ");
  }

  return "";
}

function toItems(value: unknown): DetailItem[] {
  if (!value) return [];

  if (Array.isArray(value)) {
    return value
      .map((item): DetailItem => {
        if (
          item &&
          typeof item === "object" &&
          !Array.isArray(item)
        ) {
          const object = item as Record<string, unknown>;

          const label = valueToText(
            object.label ??
              object.name ??
              object.title ??
              "",
          );

          const content = valueToText(
            object.value ??
              object.description ??
              object.text ??
              object.content ??
              "",
          );

          if (label || content) {
            return {
              label: label || content,
              value:
                content && content !== label
                  ? content
                  : "",
            };
          }
        }

        return {
          label: valueToText(item),
          value: "",
        };
      })
      .filter((item) => item.label);
  }

  if (typeof value === "object") {
    return Object.entries(value)
      .map(([key, item]) => ({
        label: key,
        value: valueToText(item),
      }))
      .filter(
        (item) => item.label || item.value,
      );
  }

  const text = valueToText(value);

  return text
    ? [{ label: text, value: "" }]
    : [];
}

function getDetailTranslation(
  product: DetailProduct,
  locale: Locale,
): DetailTranslation {
  const translations =
    product.translations as
      | DetailTranslation[]
      | undefined;

  const translation =
    translations?.find(
      (item) => item.locale === locale,
    ) ??
    (product.translation as
      | DetailTranslation
      | null) ??
    translations?.[0];

  return translation ?? {};
}

function getDetails(
  product: DetailProduct,
  locale: Locale,
) {
  const translation = getDetailTranslation(
    product,
    locale,
  );

  const basic = getProductTranslation(
    product,
    locale,
  );

  return {
    name: basic.name,
    description:
      translation.description ||
      product.description ||
      basic.description,

    specifications: toItems(
      translation.specifications ??
        product.specifications,
    ),

    features: toItems(
      translation.features ??
        product.features,
    ),

    applications: toItems(
      translation.applications ??
        product.applications,
    ),
  };
}

async function fetchProduct(
  slug: string,
  locale: Locale,
  signal: AbortSignal,
): Promise<DetailProduct> {
  const baseUrl = getApiUrl();

  const url = new URL(
    `${baseUrl}/products/slug/${encodeURIComponent(slug)}`,
  );

  url.searchParams.set("locale", locale);

  const response = await fetch(url.toString(), {
    method: "GET",
    headers: {
      Accept: "application/json",
    },
    credentials: "omit",
    signal,
  });

  if (response.status === 404) {
    throw new Error("PRODUCT_NOT_FOUND");
  }

  if (!response.ok) {
    throw new Error(
      `Products API returned ${response.status}`,
    );
  }

  const payload: unknown = await response.json();

  const result =
    payload &&
    typeof payload === "object" &&
    "data" in payload
      ? payload.data
      : payload;

  if (
    !result ||
    typeof result !== "object" ||
    !("id" in result) ||
    typeof result.id !== "string"
  ) {
    throw new Error("Invalid product response");
  }

  return result as DetailProduct;
}

function ProductDetailContent() {
  const params = useParams<{ slug: string }>();
  const router = useRouter();
  const searchParams = useSearchParams();

  const slug = params.slug;

  const locale: Locale =
    searchParams.get("locale") === "vi"
      ? "vi"
      : "en";

  const [reload, setReload] = useState(0);

  const [state, setState] = useState<ProductState>({
    key: "",
    product: null,
    error: "",
  });

  const requestKey = `${slug}:${locale}:${reload}`;

  useEffect(() => {
    if (!slug) return;

    const controller = new AbortController();

    async function loadProduct() {
      try {
        const result = await fetchProduct(
          slug,
          locale,
          controller.signal,
        );

        if (!controller.signal.aborted) {
          setState({
            key: requestKey,
            product: result,
            error: "",
          });
        }
      } catch (err) {
        if (!controller.signal.aborted) {
          setState({
            key: requestKey,
            product: null,
            error:
              err instanceof Error
                ? err.message
                : "Unknown API error",
          });
        }
      }
    }

    void loadProduct();

    return () => {
      controller.abort();
    };
  }, [slug, locale, reload, requestKey]);

  function changeLocale(next: Locale) {
    if (next === locale) return;

    const query = new URLSearchParams(
      searchParams.toString(),
    );

    query.set("locale", next);

    router.replace(
      `/products/${encodeURIComponent(slug)}?${query.toString()}`,
      { scroll: false },
    );
  }

  const t = copy[locale];

  const loading = state.key !== requestKey;
  const product = loading ? null : state.product;
  const error = loading ? "" : state.error;

  const details = product
    ? getDetails(product, locale)
    : null;

  const image = product
    ? getProductImage(product)
    : null;

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <div className={styles.container}>
          <div className={styles.headerInner}>
            <Brand />

            <nav
              className={styles.nav}
              aria-label="Main navigation"
            >
              <Link href="/">{t.home}</Link>
              <Link href="/about">{t.about}</Link>
              <Link href="/products">
                {t.products}
              </Link>
              <Link href="/markets">
                {t.markets}
              </Link>
              <Link href="/contact">
                {t.contact}
              </Link>
            </nav>

            <Link
              href="/contact"
              className={styles.headerButton}
            >
              {t.touch}
              <span aria-hidden="true">→</span>
            </Link>
          </div>
        </div>
      </header>

      <main>
        <section className={styles.hero}>
          <div className={styles.container}>
            <div className={styles.heroContent}>
              <p className={styles.eyebrow}>
                {t.eyebrow}
              </p>

              <h1>
                {details?.name || t.products}
              </h1>

              <Link
                href={`/products`}
                className={styles.backLink}
              >
                {t.back}
                <span aria-hidden="true">→</span>
              </Link>
            </div>
          </div>
        </section>

        <section className={styles.mainSection}>
          <div className={styles.container}>
            <div className={styles.toolbar}>
              <Link
                href="/"
                className={styles.homeLink}
              >
                {t.home}
              </Link>

              <span aria-hidden="true">/</span>

              <Link href="/products">
                {t.products}
              </Link>

              {details?.name && (
                <>
                  <span aria-hidden="true">/</span>

                  <span aria-current="page">
                    {details.name}
                  </span>
                </>
              )}

              <select
                aria-label="Language"
                className={styles.language}
                value={locale}
                onChange={(event) =>
                  changeLocale(
                    event.target.value as Locale,
                  )
                }
              >
                <option value="en">English</option>
                <option value="vi">
                  Tiếng Việt
                </option>
              </select>
            </div>

            {loading ? (
              <div
                className={styles.message}
                role="status"
              >
                {t.loading}
              </div>
            ) : error ? (
              <div
                className={styles.message}
                role="alert"
              >
                <h2>
                  {error === "PRODUCT_NOT_FOUND"
                    ? t.missing
                    : t.error}
                </h2>

                <p>
                  {error === "PRODUCT_NOT_FOUND"
                    ? t.missingText
                    : error}
                </p>

                {error !== "PRODUCT_NOT_FOUND" && (
                  <button
                    type="button"
                    className={styles.retry}
                    onClick={() =>
                      setReload((value) => value + 1)
                    }
                  >
                    {t.retry} →
                  </button>
                )}
              </div>
            ) : product && details ? (
              <>
                <div className={styles.overview}>
                  <div className={styles.visual}>
                    {image ? (
                      <Image
                        src={image}
                        alt={
                          product.coverMedia?.alt ||
                          details.name ||
                          "MILA GLOBAL product"
                        }
                        fill
                        unoptimized
                        sizes="(max-width: 800px) 100vw, 50vw"
                        className={styles.productImage}
                        priority
                      />
                    ) : (
                      <span
                        className={styles.placeholder}
                      >
                        {t.noImage}
                      </span>
                    )}
                  </div>

                  <div className={styles.overviewText}>
                    <p
                      className={styles.sectionEyebrow}
                    >
                      MILA GLOBAL
                    </p>

                    <h2>{details.name}</h2>

                    {details.description && (
                      <p
                        className={styles.description}
                      >
                        {details.description}
                      </p>
                    )}

                    <Link
                      href="/contact"
                      className={styles.contactButton}
                    >
                      {t.inquiryButton}
                      <span aria-hidden="true">
                        →
                      </span>
                    </Link>
                  </div>
                </div>

                {details.specifications.length > 0 && (
                  <section
                    className={styles.infoSection}
                  >
                    <h2>{t.specifications}</h2>

                    <dl
                      className={
                        styles.specifications
                      }
                    >
                      {details.specifications.map(
                        (item, index) => (
                          <div
                            className={styles.specRow}
                            key={`${item.label}-${index}`}
                          >
                            <dt>{item.label}</dt>

                            <dd>
                              {item.value || "—"}
                            </dd>
                          </div>
                        ),
                      )}
                    </dl>
                  </section>
                )}

                {details.features.length > 0 && (
                  <section
                    className={styles.infoSection}
                  >
                    <h2>{t.features}</h2>

                    <div className={styles.infoGrid}>
                      {details.features.map(
                        (item, index) => (
                          <article
                            className={styles.infoCard}
                            key={`${item.label}-${index}`}
                          >
                            <h3>{item.label}</h3>

                            {item.value && (
                              <p>{item.value}</p>
                            )}
                          </article>
                        ),
                      )}
                    </div>
                  </section>
                )}

                {details.applications.length > 0 && (
                  <section
                    className={styles.infoSection}
                  >
                    <h2>{t.applications}</h2>

                    <div className={styles.infoGrid}>
                      {details.applications.map(
                        (item, index) => (
                          <article
                            className={styles.infoCard}
                            key={`${item.label}-${index}`}
                          >
                            <h3>{item.label}</h3>

                            {item.value && (
                              <p>{item.value}</p>
                            )}
                          </article>
                        ),
                      )}
                    </div>
                  </section>
                )}

                <section className={styles.inquiry}>
                  <p
                    className={styles.sectionEyebrow}
                  >
                    MILA GLOBAL
                  </p>

                  <h2>{t.inquiry}</h2>

                  <p>{t.inquiryText}</p>

                  <Link
                    href="/contact"
                    className={styles.contactButton}
                  >
                    {t.inquiryButton}
                    <span aria-hidden="true">
                      →
                    </span>
                  </Link>
                </section>
              </>
            ) : null}
          </div>
        </section>
      </main>

      <footer className={styles.footer}>
        <div className={styles.container}>
          <div className={styles.footerMain}>
            <Brand />

            <p>
              MILA Global connects motorcycles and
              related products with growing
              international markets.
            </p>
          </div>

          <div className={styles.footerBottom}>
            <span>
              © 2026 MILA Global. All rights reserved.
            </span>

            <div className={styles.legal}>
              <Link href="/privacy">
                Privacy Policy
              </Link>

              <Link href="/terms">
                Terms of Service
              </Link>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}

export default function ProductDetailPage() {
  return (
    <Suspense
      fallback={
        <div className={styles.page}>
          <div
            className={styles.message}
            role="status"
          >
            Loading product...
          </div>
        </div>
      }
    >
      <ProductDetailContent />
    </Suspense>
  );
}
