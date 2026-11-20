
"use client";

import Image from "next/image";
import Link from "next/link";
import {
  useEffect,
  useMemo,
  useState,
} from "react";

import {
  ContactBanner,
  PageHero,
  PublicShell,
} from "../../components/public-shell";

import {
  fetchNews,
  getNewsImage,
  type NewsItem,
} from "../../lib/news";

import {
  type Locale,
} from "../../lib/products";

import styles from "./news.module.css";
import { cmsText, usePublishedSections } from "../../lib/site-content";
import { useSiteLocale } from "../../lib/site-locale";

export default function NewsPage() {
  const [locale, setLocale] = useSiteLocale();

  const [items, setItems] =
    useState<NewsItem[]>([]);

  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();

    async function load() {
      try {
        const data = await fetchNews(
          locale,
          controller.signal,
        );

        if (!controller.signal.aborted) {
          setItems(data);
          setError("");
        }
      } catch (cause) {
        if (!controller.signal.aborted) {
          setError(
            cause instanceof Error
              ? cause.message
              : "Unable to load news.",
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

  const cms = usePublishedSections("news", locale);

  const filtered = useMemo(() => {
    const keyword = search.trim().toLowerCase();

    return items.filter((item) =>
      `${item.title ?? ""} ${item.excerpt ?? ""}`
        .toLowerCase()
        .includes(keyword),
    );
  }, [items, search]);

  return (
    <PublicShell active="news" locale={locale}>
      <PageHero
        eyebrow={cmsText(cms, "hero", "eyebrow", "MILA GLOBAL NEWS")}
        title={cmsText(cms, "hero", "title", "News & Updates")}
        description={cmsText(cms, "hero", "description", "Explore the latest news and updates published by MILA GLOBAL.")}
      />

      <section className={styles.content}>
        <div className={styles.container}>
          <div className={styles.toolbar}>
            <input
              type="search"
              value={search}
              placeholder={locale === "vi" ? "Tìm tin tức..." : "Search news..."}
              aria-label="Search news"
              onChange={(event) =>
                setSearch(event.target.value)
              }
            />

            <select
              value={locale}
              aria-label="News language"
              onChange={(event) => {
                setLoading(true);
                setLocale(
                  event.target.value as Locale,
                );
              }}
            >
              <option value="en">English</option>
              <option value="vi">Tiếng Việt</option>
            </select>
          </div>

          {loading ? (
            <p role="status">{locale === "vi" ? "Đang tải tin tức..." : "Loading news..."}</p>
          ) : error ? (
            <p role="alert">{error}</p>
          ) : filtered.length === 0 ? (
            <p>{locale === "vi" ? "Không tìm thấy tin tức." : "No news found."}</p>
          ) : (
            <div className={styles.grid}>
              {filtered.map((item) => {
                const image = getNewsImage(item);

                return (
                  <article
                    className={styles.card}
                    key={item.id}
                  >
                    <div className={styles.visual}>
                      {image ? (
                        <Image
                          src={image}
                          alt={
                            item.news?.coverMedia?.alt ??
                            item.title ??
                            "MILA GLOBAL news"
                          }
                          fill
                          unoptimized
                          sizes="(max-width: 700px) 100vw, 33vw"
                          className={styles.image}
                        />
                      ) : (
                        <span>MILA GLOBAL</span>
                      )}
                    </div>

                    <h2>{item.title}</h2>

                    {item.excerpt && (
                      <p>{item.excerpt}</p>
                    )}

                    {item.slug && (
                      <Link
                        href={`/news/${encodeURIComponent(item.slug)}?locale=${locale}`}
                        className={styles.details}
                      >
                        {locale === "vi" ? "Đọc thêm" : "Read more"} →
                      </Link>
                    )}
                  </article>
                );
              })}
            </div>
          )}
        </div>
      </section>

      <ContactBanner />
    </PublicShell>
  );
}
