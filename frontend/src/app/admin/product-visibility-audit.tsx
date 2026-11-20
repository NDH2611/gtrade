
"use client";

import { useEffect, useState } from "react";
import { getApiUrl } from "../../lib/products";
import styles from "./product-visibility-audit.module.css";

type ProductStatus = "DRAFT" | "PUBLISHED" | "ARCHIVED";

type AdminProduct = {
  id: string;
  status: ProductStatus;
};

type PublicProduct = {
  id?: string;
  productId?: string;
  name?: string;
  product?: {
    id?: string;
  };
};

type Visibility = {
  id: string;
  status: ProductStatus;
  name: string;
  en: boolean;
  vi: boolean;
};

function asArray<T>(value: unknown): T[] {
  if (Array.isArray(value)) return value as T[];

  if (
    value &&
    typeof value === "object" &&
    "data" in value &&
    Array.isArray(value.data)
  ) {
    return value.data as T[];
  }

  return [];
}

async function getJson(
  path: string,
  signal: AbortSignal,
  authenticated = false,
): Promise<unknown> {
  const response = await fetch(
    `${getApiUrl()}${path}`,
    {
      method: "GET",
      credentials: authenticated ? "include" : "omit",
      cache: "no-store",
      signal,
    },
  );

  if (!response.ok) {
    throw new Error(
      `${path}: HTTP ${response.status}`,
    );
  }

  return response.json();
}

function realId(item: PublicProduct): string {
  return item.productId ?? item.product?.id ?? "";
}

export default function ProductVisibilityAudit({
  refreshKey = 0,
}: {
  refreshKey?: number;
}) {
  const [items, setItems] = useState<Visibility[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [revision, setRevision] = useState(0);

  useEffect(() => {
    const controller = new AbortController();

    async function load() {
      try {
        const [adminData, enData, viData] =
          await Promise.all([
            getJson(
              "/products/admin/all",
              controller.signal,
              true,
            ),
            getJson(
              "/products?locale=en",
              controller.signal,
            ),
            getJson(
              "/products?locale=vi",
              controller.signal,
            ),
          ]);

        if (controller.signal.aborted) return;

        const admin = asArray<AdminProduct>(adminData);
        const english = asArray<PublicProduct>(enData);
        const vietnamese = asArray<PublicProduct>(viData);

        const enIds = new Set(
          english.map(realId).filter(Boolean),
        );

        const viIds = new Set(
          vietnamese.map(realId).filter(Boolean),
        );

        const names = new Map<string, string>();

        for (const item of [...english, ...vietnamese]) {
          const id = realId(item);

          if (id && item.name && !names.has(id)) {
            names.set(id, item.name);
          }
        }

        setItems(
          admin.map((item) => ({
            id: item.id,
            status: item.status,
            name:
              names.get(item.id) ??
              `Product ${item.id.slice(0, 8)}`,
            en: enIds.has(item.id),
            vi: viIds.has(item.id),
          })),
        );

        setError("");
      } catch (cause) {
        if (!controller.signal.aborted) {
          setError(
            cause instanceof Error
              ? cause.message
              : "Unable to check product visibility.",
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
  }, [refreshKey, revision]);

  const published = items.filter(
    (item) => item.status === "PUBLISHED",
  );

  const hidden = published.filter(
    (item) => !item.en || !item.vi,
  );

  const both = published.filter(
    (item) => item.en && item.vi,
  ).length;

  return (
    <section
      className={styles.audit}
      aria-label="Product publication audit"
    >
      <div className={styles.heading}>
        <div>
          <h2>Product visibility check</h2>
          <p>
            Compare published products against the
            English and Vietnamese public catalogs.
          </p>
        </div>

        <button
          type="button"
          className={styles.refresh}
          disabled={loading}
          onClick={() =>
            setRevision((value) => value + 1)
          }
        >
          {loading ? "Checking..." : "Recheck"}
        </button>
      </div>

      {error ? (
        <p className={styles.error} role="alert">
          Visibility check failed: {error}
        </p>
      ) : loading ? (
        <p role="status">Checking publication...</p>
      ) : (
        <>
          <div className={styles.summary}>
            <div>
              <strong>{published.length}</strong>
              <span>Published in Admin</span>
            </div>

            <div>
              <strong>
                {published.filter((item) => item.en).length}
              </strong>
              <span>Visible in EN</span>
            </div>

            <div>
              <strong>
                {published.filter((item) => item.vi).length}
              </strong>
              <span>Visible in VI</span>
            </div>

            <div>
              <strong>{both}</strong>
              <span>Visible in both</span>
            </div>
          </div>

          {hidden.length === 0 ? (
            <p className={styles.success}>
              All published products are visible in
              both language catalogs.
            </p>
          ) : (
            <div className={styles.warning}>
              <strong>
                {hidden.length} published product(s)
                need attention
              </strong>

              <p>
                These products are marked PUBLISHED
                but are missing from at least one
                public language catalog. Check their
                translations in Product Editor.
              </p>

              <div className={styles.list}>
                {hidden.map((item) => (
                  <div
                    key={item.id}
                    className={styles.item}
                  >
                    <div className={styles.identity}>
                      <strong>{item.name}</strong>
                      <small>{item.id}</small>
                    </div>

                    <div className={styles.languages}>
                      <span
                        className={
                          item.en
                            ? styles.visible
                            : styles.missing
                        }
                      >
                        EN:{" "}
                        {item.en
                          ? "Visible"
                          : "Not visible"}
                      </span>

                      <span
                        className={
                          item.vi
                            ? styles.visible
                            : styles.missing
                        }
                      >
                        VI:{" "}
                        {item.vi
                          ? "Visible"
                          : "Not visible"}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </>
      )}
    </section>
  );
}
