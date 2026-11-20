
"use client";

import Link from "next/link";
import {
  useEffect,
  useState,
} from "react";

import {
  ContactBanner,
  PageHero,
  PublicShell,
} from "../../components/public-shell";

import {
  fetchProducts,
  getProductTranslation,
  getRealProductId,
  type Product,
} from "../../lib/products";

import styles from "./favorites.module.css";

const storageKey = "mila-favorites";

function readFavorites(): string[] {
  try {
    const raw = localStorage.getItem(storageKey);
    const value: unknown = JSON.parse(raw || "[]");

    return Array.isArray(value)
      ? value.filter(
          (item): item is string =>
            typeof item === "string",
        )
      : [];
  } catch {
    return [];
  }
}

export default function FavoritesPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [favorites, setFavorites] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();

    async function load() {
      try {
        const [items] = await Promise.all([
          fetchProducts("en", controller.signal),
        ]);

        if (!controller.signal.aborted) {
          setProducts(items);
          setFavorites(readFavorites());
        }
      } catch (cause) {
        if (!controller.signal.aborted) {
          setError(
            cause instanceof Error
              ? cause.message
              : "Unable to load favorites.",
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
  }, []);

  function toggle(id: string) {
    setFavorites((current) => {
      const next = current.includes(id)
        ? current.filter((value) => value !== id)
        : [...current, id];

      localStorage.setItem(
        storageKey,
        JSON.stringify(next),
      );

      return next;
    });
  }

  const selected = products.filter((product) =>
    favorites.includes(getRealProductId(product)),
  );

  return (
    <PublicShell active="favorites">
      <PageHero
        eyebrow="MILA GLOBAL"
        title="Favorite Products"
        description="Keep track of the products you are interested in."
      />

      <section className={styles.content}>
        <div className={styles.container}>
          {loading ? (
            <p role="status">Loading favorites...</p>
          ) : error ? (
            <p role="alert">{error}</p>
          ) : selected.length === 0 ? (
            <div className={styles.empty}>
              <h2>No favorite products yet.</h2>
              <p>
                Browse our products to explore
                available motorcycles, parts
                and accessories.
              </p>

              <Link href="/products" className={styles.button}>
                Explore products →
              </Link>
            </div>
          ) : (
            <div className={styles.grid}>
              {selected.map((product) => {
                const translation =
                  getProductTranslation(product, "en");

                const id = getRealProductId(product);

                return (
                  <article className={styles.card} key={id}>
                    <div className={styles.visual}>
                      MILA GLOBAL
                    </div>

                    <h2>{translation.name}</h2>
                    <p>{translation.description}</p>

                    <div className={styles.actions}>
                      <Link
                        href={`/products/${encodeURIComponent(
                          translation.slug,
                        )}?locale=en`}
                      >
                        More details →
                      </Link>

                      <button
                        type="button"
                        onClick={() => toggle(id)}
                      >
                        Remove favorite
                      </button>
                    </div>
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
