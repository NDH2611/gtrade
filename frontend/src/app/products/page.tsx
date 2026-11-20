
"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";

import {
  fetchProducts,
  getProductImage,
  getProductTranslation,
  type Locale,
  type Product,
} from "../../lib/products";

import styles from "./products.module.css";
import LanguageSwitch from "../../components/language-switch";
import { cmsText, usePublishedSections } from "../../lib/site-content";
import { useSiteLocale } from "../../lib/site-locale";

const labels = {
  en: {
    home: "Home",
    about: "About",
    products: "Products",
    markets: "Markets",
    contact: "Contact",
    touch: "Get in touch",
    eyebrow: "OUR PRODUCTS",
    title: "Products for Growing Markets",
    intro:
      "Explore motorcycles, components and accessories for international markets.",
    search: "Search products...",
    featured: "Featured only",
    loading: "Loading products...",
    error: "Unable to load products",
    retry: "Try again",
    empty: "No products found.",
    emptyHint: "Try changing your search or filters.",
    details: "More details",
    results: "products",
    back: "Back to home",
  },
  vi: {
    home: "Trang chủ",
    about: "Giới thiệu",
    products: "Sản phẩm",
    markets: "Thị trường",
    contact: "Liên hệ",
    touch: "Liên hệ ngay",
    eyebrow: "SẢN PHẨM",
    title: "Sản phẩm cho thị trường phát triển",
    intro:
      "Khám phá xe máy, linh kiện và phụ kiện dành cho thị trường quốc tế.",
    search: "Tìm kiếm sản phẩm...",
    featured: "Chỉ sản phẩm nổi bật",
    loading: "Đang tải sản phẩm...",
    error: "Không thể tải sản phẩm",
    retry: "Thử lại",
    empty: "Không tìm thấy sản phẩm.",
    emptyHint: "Hãy thay đổi từ khóa hoặc bộ lọc.",
    details: "Xem chi tiết",
    results: "sản phẩm",
    back: "Về trang chủ",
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

export default function ProductsPage() {
  const [locale, setLocale] = useSiteLocale();
  const [products, setProducts] = useState<Product[]>([]);
  const [search, setSearch] = useState("");
  const [featuredOnly, setFeaturedOnly] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reload, setReload] = useState(0);

  const t = labels[locale];
  const cms = usePublishedSections("products", locale);
  const footerCms = usePublishedSections("footer", locale);

  useEffect(() => {
    const controller = new AbortController();

    async function loadProducts() {
      setLoading(true);
      setError("");

      try {
        const result = await fetchProducts(
          locale,
          controller.signal,
        );

        if (!controller.signal.aborted) {
          setProducts(result);
        }
      } catch (err) {
        if (!controller.signal.aborted) {
          setProducts([]);
          setError(
            err instanceof Error
              ? err.message
              : "Unknown API error",
          );
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    void loadProducts();

    return () => controller.abort();
  }, [locale, reload]);

  const filtered = useMemo(() => {
    const keyword = search.trim().toLocaleLowerCase();

    return products.filter((product) => {
      if (
        product.status &&
        product.status.toUpperCase() !== "PUBLISHED"
      ) {
        return false;
      }

      if (featuredOnly && !product.featured) {
        return false;
      }

      const translation = getProductTranslation(
        product,
        locale,
      );

      if (!keyword) return true;

      return `${translation.name} ${translation.description}`
        .toLocaleLowerCase()
        .includes(keyword);
    });
  }, [products, locale, search, featuredOnly]);

  return (
    <div className={styles.page}>
      <LanguageSwitch />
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
              <Link href="/products" aria-current="page">
                {t.products}
              </Link>
              <Link href="/markets">{t.markets}</Link>
              <Link href="/contact">{t.contact}</Link>
            </nav>

            <Link
              className={styles.headerButton}
              href="/contact"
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
            <div className={styles.heroInner}>
              <p className={styles.eyebrow}>
                {cmsText(cms, "hero", "eyebrow", t.eyebrow)}
              </p>

              <h1>{cmsText(cms, "hero", "title", t.title)}</h1>

              <p>{cmsText(cms, "hero", "description", t.intro)}</p>

              <Link
                className={styles.backLink}
                href="/"
              >
                <span>{t.back}</span>
                <span
                  className={styles.buttonArrow}
                  aria-hidden="true"
                >
                  →
                </span>
              </Link>
            </div>
          </div>
        </section>

        <section className={styles.catalog}>
          <div className={styles.container}>
            <div className={styles.toolbar}>
              <input
                className={styles.search}
                type="search"
                aria-label={t.search}
                placeholder={t.search}
                value={search}
                onChange={(event) =>
                  setSearch(event.target.value)
                }
              />

              <div className={styles.filters}>
                <label className={styles.featured}>
                  <input
                    type="checkbox"
                    checked={featuredOnly}
                    onChange={(event) =>
                      setFeaturedOnly(event.target.checked)
                    }
                  />
                  <span>{t.featured}</span>
                </label>

                <select
                  className={styles.language}
                  aria-label="Language"
                  value={locale}
                  onChange={(event) =>
                    setLocale(
                      event.target.value as Locale,
                    )
                  }
                >
                  <option value="en">English</option>
                  <option value="vi">Tiếng Việt</option>
                </select>
              </div>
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
                <h2>{t.error}</h2>
                <p>{error}</p>

                <button
                  className={styles.retry}
                  type="button"
                  onClick={() =>
                    setReload((value) => value + 1)
                  }
                >
                  {t.retry} →
                </button>
              </div>
            ) : (
              <>
                <p className={styles.count}>
                  {filtered.length} {t.results}
                </p>

                {filtered.length === 0 ? (
                  <div className={styles.message}>
                    <h2>{t.empty}</h2>
                    <p>{t.emptyHint}</p>
                  </div>
                ) : (
                  <div className={styles.grid}>
                    {filtered.map((product) => {
                      const translation =
                        getProductTranslation(
                          product,
                          locale,
                        );

                      const image =
                        getProductImage(product);

                      return (
                        <article
                          className={styles.card}
                          key={product.id}
                        >
                          <div className={styles.visual}>
                            {image ? (
                              <Image
                                src={image}
                                alt={
                                  product.coverMedia?.alt ||
                                  translation.name ||
                                  "MILA GLOBAL product"
                                }
                                fill
                                unoptimized
                                sizes="(max-width: 640px) 100vw, (max-width: 900px) 50vw, 33vw"
                                className={styles.image}
                              />
                            ) : (
                              <span
                                className={styles.placeholder}
                              >
                                MILA GLOBAL
                              </span>
                            )}
                          </div>

                          <div className={styles.cardContent}>
                            <h2>
                              {translation.name ||
                                (locale === "vi"
                                  ? "Sản phẩm"
                                  : "Product")}
                            </h2>

                            <p>
                              {translation.description}
                            </p>

                            {translation.slug && (
                              <Link
                                className={styles.details}
                                href={`/products/${encodeURIComponent(
                                  translation.slug,
                                )}?locale=${locale}`}
                              >
                                {t.details}
                                <span aria-hidden="true">
                                  {" "}→
                                </span>
                              </Link>
                            )}
                          </div>
                        </article>
                      );
                    })}
                  </div>
                )}
              </>
            )}
          </div>
        </section>
      </main>

      <footer className={styles.footer}>
        <div className={styles.container}>
          <div className={styles.footerMain}>
            <Brand />

            <p>
              {cmsText(footerCms, "main", "description", "MILA Global connects motorcycles and related products with growing international markets.")}
            </p>
          </div>

          <div className={styles.footerBottom}>
            <span>
              {cmsText(footerCms, "main", "copyright", "© 2026 MILA Global. All rights reserved.")}
            </span>

            <div>
              <Link href="/privacy">
                {cmsText(footerCms, "main", "privacyText", "Privacy Policy")}
              </Link>

              <Link href="/terms">
                {cmsText(footerCms, "main", "termsText", "Terms of Service")}
              </Link>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
