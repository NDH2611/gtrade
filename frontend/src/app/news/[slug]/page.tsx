
"use client";

import Link from "next/link";
import Image from "next/image";
import {
  Suspense,
  useEffect,
  useState,
} from "react";
import {
  useParams,
  useSearchParams,
} from "next/navigation";

import {
  ContactBanner,
  PageHero,
  PublicShell,
} from "../../../components/public-shell";

import {
  fetchNewsBySlug,
  getNewsImage,
  type NewsItem,
} from "../../../lib/news";

import type { Locale } from "../../../lib/products";
import styles from "./detail.module.css";

type State = {
  key: string;
  item: NewsItem | null;
  error: string;
};

function NewsDetailContent() {
  const params = useParams<{ slug: string }>();
  const query = useSearchParams();

  const locale: Locale =
    query.get("locale") === "vi" ? "vi" : "en";

  const slug = params.slug;
  const requestKey = `${slug}:${locale}`;

  const [state, setState] = useState<State>({
    key: "",
    item: null,
    error: "",
  });

  useEffect(() => {
    const controller = new AbortController();

    async function load() {
      try {
        const item = await fetchNewsBySlug(
          slug,
          locale,
          controller.signal,
        );

        if (!controller.signal.aborted) {
          setState({
            key: requestKey,
            item,
            error: "",
          });
        }
      } catch (cause) {
        if (!controller.signal.aborted) {
          setState({
            key: requestKey,
            item: null,
            error:
              cause instanceof Error
                ? cause.message
                : "Unable to load article.",
          });
        }
      }
    }

    void load();

    return () => controller.abort();
  }, [slug, locale, requestKey]);

  const loading = state.key !== requestKey;
  const item = loading ? null : state.item;
  const image = item ? getNewsImage(item) : null;

  return (
    <PublicShell active="news">
      <PageHero
        eyebrow="MILA GLOBAL NEWS"
        title={item?.title || "News & Updates"}
        backHref="/news"
        backLabel="Back to news"
      />

      <section className={styles.content}>
        <div className={styles.container}>
          {loading ? (
            <p role="status">Loading article...</p>
          ) : state.error ? (
            <p role="alert">{state.error}</p>
          ) : item ? (
            <article className={styles.article}>
              {image && (
                <div className={styles.visual}>
                  <Image
                    src={image}
                    alt={
                      item.news?.coverMedia?.alt ??
                      item.title ??
                      "MILA GLOBAL news"
                    }
                    fill
                    unoptimized
                    sizes="(max-width: 900px) 100vw, 900px"
                    className={styles.image}
                    priority
                  />
                </div>
              )}

              <h2>{item.title}</h2>

              {item.excerpt && (
                <p className={styles.excerpt}>
                  {item.excerpt}
                </p>
              )}

              {item.content && (
                <div className={styles.body}>
                  {item.content.split("\n").map(
                    (line, index) =>
                      line.trim() ? (
                        <p key={index}>{line}</p>
                      ) : null,
                  )}
                </div>
              )}

              <Link
                href="/news"
                className={styles.back}
              >
                Back to news →
              </Link>
            </article>
          ) : null}
        </div>
      </section>

      <ContactBanner />
    </PublicShell>
  );
}

export default function NewsDetailPage() {
  return (
    <Suspense
      fallback={
        <p role="status">Loading article...</p>
      }
    >
      <NewsDetailContent />
    </Suspense>
  );
}
