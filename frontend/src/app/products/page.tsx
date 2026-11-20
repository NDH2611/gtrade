
"use client";

import Link from "next/link";
import {
  useEffect,
  useMemo,
  useState,
} from "react";

import {
  fetchProducts,
  getProductImage,
  getProductTranslation,
  type Locale,
  type Product,
} from "../../lib/products";

export default function ProductsPage() {
  const [locale, setLocale] = useState<Locale>("en");
  const [products, setProducts] = useState<Product[]>([]);
  const [search, setSearch] = useState("");
  const [featuredOnly, setFeaturedOnly] =
    useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();

    async function load() {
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
              : "Unable to load products",
          );
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    void load();

    return () => controller.abort();
  }, [locale]);

  const vi = locale === "vi";

  const filtered = useMemo(() => {
    const keyword = search.trim().toLowerCase();

    return products.filter((product) => {
      if (product.status &&
          product.status !== "PUBLISHED") {
        return false;
      }

      if (featuredOnly && !product.featured) {
        return false;
      }

      const item = getProductTranslation(
        product,
        locale,
      );

      return (
        !keyword ||
        `${item.name} ${item.description}`
          .toLowerCase()
          .includes(keyword)
      );
    });
  }, [products, search, featuredOnly, locale]);

  return (
    <main
      style={{
        minHeight: "100vh",
        background: "#fff",
        color: "#101c2b",
      }}
    >
      <header
        style={{
          background: "#071426",
          color: "#fff",
          borderBottom:
            "1px solid rgba(255,255,255,.1)",
        }}
      >
        <div
          className="container"
          style={{
            minHeight: 82,
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            flexWrap: "wrap",
            gap: 20,
            paddingBlock: 15,
          }}
        >
          <Link
            href="/"
            style={{
              fontWeight: 800,
              fontSize: 24,
              letterSpacing: -1,
            }}
          >
            MILA
            <span
              style={{
                display: "block",
                fontSize: 10,
                letterSpacing: 4,
              }}
            >
              GLOBAL
            </span>
          </Link>

          <nav
            style={{
              display: "flex",
              gap: 24,
              flexWrap: "wrap",
              fontSize: 13,
            }}
          >
            <Link href="/">
              {vi ? "Trang chủ" : "Home"}
            </Link>
            <Link href="/about">
              {vi ? "Giới thiệu" : "About"}
            </Link>
            <Link href="/products">
              {vi ? "Sản phẩm" : "Products"}
            </Link>
            <Link href="/markets">
              {vi ? "Thị trường" : "Markets"}
            </Link>
            <Link href="/contact">
              {vi ? "Liên hệ" : "Contact"}
            </Link>
          </nav>
        </div>
      </header>

      <section
        style={{
          background:
            "linear-gradient(110deg,#071426,#123b65)",
          color: "#fff",
          padding: "85px 0 90px",
        }}
      >
        <div className="container">
          <p className="eyebrow eyebrow-light">
            MILA GLOBAL
          </p>

          <h1
            style={{
              fontSize: "clamp(38px,5vw,64px)",
              lineHeight: 1.1,
              letterSpacing: "-2px",
              fontWeight: 800,
              margin: "0 0 22px",
            }}
          >
            {vi
              ? "Sản phẩm của chúng tôi"
              : "Our Products"}
          </h1>

          <p
            style={{
              maxWidth: 550,
              lineHeight: 1.8,
              color: "#c4d0df",
              margin: 0,
            }}
          >
            {vi
              ? "Khám phá các sản phẩm và giải pháp dành cho thị trường quốc tế."
              : "Explore our products and solutions for growing international markets."}
          </p>
        </div>
      </section>

      <section
        className="container"
        style={{ paddingBlock: "65px 100px" }}
      >
        <div
          style={{
            display: "flex",
            gap: 16,
            flexWrap: "wrap",
            alignItems: "center",
            justifyContent: "space-between",
            marginBottom: 35,
          }}
        >
          <input
            aria-label={
              vi ? "Tìm sản phẩm" : "Search products"
            }
            value={search}
            onChange={(event) =>
              setSearch(event.target.value)
            }
            placeholder={
              vi
                ? "Tìm kiếm sản phẩm..."
                : "Search products..."
            }
            style={{
              flex: "1 1 260px",
              maxWidth: 460,
              minHeight: 46,
              padding: "0 16px",
              border: "1px solid #d4dce6",
              borderRadius: 6,
              background: "#fff",
              color: "#101c2b",
            }}
          />

          <div
            style={{
              display: "flex",
              alignItems: "center",
              flexWrap: "wrap",
              gap: 20,
            }}
          >
            <label
              style={{
                display: "flex",
                alignItems: "center",
                gap: 8,
                fontSize: 13,
              }}
            >
              <input
                type="checkbox"
                checked={featuredOnly}
                onChange={(event) =>
                  setFeaturedOnly(
                    event.target.checked,
                  )
                }
              />
              {vi ? "Nổi bật" : "Featured only"}
            </label>

            <select
              aria-label="Language"
              value={locale}
              onChange={(event) =>
                setLocale(
                  event.target.value as Locale,
                )
              }
              style={{
                minHeight: 42,
                padding: "0 12px",
                border: "1px solid #d4dce6",
                borderRadius: 6,
                background: "#fff",
                color: "#101c2b",
              }}
            >
              <option value="en">English</option>
              <option value="vi">Tiếng Việt</option>
            </select>
          </div>
        </div>

        {loading ? (
          <p role="status">
            {vi
              ? "Đang tải sản phẩm..."
              : "Loading products..."}
          </p>
        ) : error ? (
          <div role="alert">
            <h2 style={{ fontSize: 22 }}>
              {vi
                ? "Không thể tải sản phẩm"
                : "Unable to load products"}
            </h2>
            <p style={{ color: "#637083" }}>
              {error}
            </p>
            <p style={{ color: "#637083" }}>
              {vi
                ? "Kiểm tra kết nối API và thử lại."
                : "Check the API connection and try again."}
            </p>
          </div>
        ) : filtered.length === 0 ? (
          <p style={{ color: "#637083" }}>
            {vi
              ? "Không tìm thấy sản phẩm phù hợp."
              : "No matching products found."}
          </p>
        ) : (
          <div
            style={{
              display: "grid",
              gridTemplateColumns:
                "repeat(auto-fit,minmax(min(100%,260px),1fr))",
              gap: 28,
            }}
          >
            {filtered.map((product) => {
              const item = getProductTranslation(
                product,
                locale,
              );

              const image = getProductImage(product);

              return (
                <article
                  key={product.id}
                  style={{
                    border: "1px solid #e7ebf0",
                    background: "#fff",
                    overflow: "hidden",
                  }}
                >
                  <div
                    style={{
                      aspectRatio: "1.55",
                      background: "#0b2a52",
                      overflow: "hidden",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                    }}
                  >
                    {image ? (
                      // External API image; URL validated in helper.
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={image}
                        alt={
                          product.coverMedia?.alt ??
                          item.name
                        }
                        loading="lazy"
                        style={{
                          width: "100%",
                          height: "100%",
                          objectFit: "cover",
                        }}
                      />
                    ) : (
                      <span
                        style={{
                          color: "#a8c7e7",
                          fontSize: 12,
                          letterSpacing: 2,
                        }}
                      >
                        MILA GLOBAL
                      </span>
                    )}
                  </div>

                  <div style={{ padding: 22 }}>
                    <h2
                      style={{
                        fontSize: 21,
                        margin: "0 0 12px",
                      }}
                    >
                      {item.name ||
                        (vi
                          ? "Sản phẩm"
                          : "Product")}
                    </h2>

                    <p
                      style={{
                        color: "#637083",
                        lineHeight: 1.7,
                        minHeight: 48,
                        fontSize: 14,
                      }}
                    >
                      {item.description}
                    </p>

                    {item.slug && (
                      <Link
                        href={`/products/${encodeURIComponent(item.slug)}?locale=${locale}`}
                        style={{
                          fontWeight: 700,
                          fontSize: 13,
                          color: "#0b4d86",
                        }}
                      >
                        {vi
                          ? "Xem chi tiết"
                          : "More details"}{" "}
                        ↗
                      </Link>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      <footer
        style={{
          background: "#07111e",
          color: "#a6b2c2",
          padding: "36px 0",
          fontSize: 13,
        }}
      >
        <div className="container">
          © 2026 MILA GLOBAL. All rights reserved.
        </div>
      </footer>
    </main>
  );
}
