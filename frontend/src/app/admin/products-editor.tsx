
"use client";

import {
  useCallback,
  useEffect,
  useState,
} from "react";
import { getApiUrl } from "../../lib/products";
import MediaPicker from "./media-picker";
import styles from "./products-editor.module.css";

type Locale = "en" | "vi";
type ProductStatus = "DRAFT" | "PUBLISHED" | "ARCHIVED";

type Translation = {
  locale: Locale;
  name: string;
  slug: string;
  shortDescription: string;
  description: string;
  specifications: Record<string, string>;
  applications: string[];
  features: string[];
  seoTitle: string | null;
  seoDescription: string | null;
};

type ProductRecord = {
  id: string;
  coverMediaId: string | null;
  coverMedia?: {
    id: string;
    url: string;
    alt?: string | null;
  } | null;
  status: ProductStatus;
  featured: boolean;
  sortOrder: number;
  translations?: Translation[];
};

type MediaRecord = {
  id: string;
  url: string;
};

type ProductForm = {
  coverMediaId: string | null;
  coverPath: string;
  status: ProductStatus;
  featured: boolean;
  sortOrder: number;
  translations: Record<Locale, TranslationForm>;
};

type TranslationForm = {
  name: string;
  slug: string;
  shortDescription: string;
  description: string;
  specifications: string;
  applications: string;
  features: string;
  seoTitle: string;
  seoDescription: string;
};

const statusOptions: ProductStatus[] = [
  "DRAFT",
  "PUBLISHED",
  "ARCHIVED",
];

function blankTranslation(): TranslationForm {
  return {
    name: "",
    slug: "",
    shortDescription: "",
    description: "",
    specifications: "",
    applications: "",
    features: "",
    seoTitle: "",
    seoDescription: "",
  };
}

function blankForm(): ProductForm {
  return {
    coverMediaId: null,
    coverPath: "",
    status: "DRAFT",
    featured: false,
    sortOrder: 0,
    translations: {
      en: blankTranslation(),
      vi: blankTranslation(),
    },
  };
}

function fromTranslation(
  translation?: Translation,
): TranslationForm {
  if (!translation) return blankTranslation();

  return {
    name: translation.name ?? "",
    slug: translation.slug ?? "",
    shortDescription:
      translation.shortDescription ?? "",
    description: translation.description ?? "",
    specifications: Object.entries(
      translation.specifications ?? {},
    )
      .map(([key, value]) => `${key}: ${value}`)
      .join("\n"),
    applications: (
      translation.applications ?? []
    ).join("\n"),
    features: (
      translation.features ?? []
    ).join("\n"),
    seoTitle: translation.seoTitle ?? "",
    seoDescription:
      translation.seoDescription ?? "",
  };
}

function fromProduct(
  product: ProductRecord,
): ProductForm {
  return {
    coverMediaId: product.coverMediaId,
    coverPath: product.coverMedia?.url ?? "",
    status: product.status,
    featured: product.featured,
    sortOrder: product.sortOrder,
    translations: {
      en: fromTranslation(
        product.translations?.find(
          (item) => item.locale === "en",
        ),
      ),
      vi: fromTranslation(
        product.translations?.find(
          (item) => item.locale === "vi",
        ),
      ),
    },
  };
}

function splitLines(value: string): string[] {
  return value
    .split("\n")
    .map((item) => item.trim())
    .filter(Boolean);
}

function parseSpecifications(
  value: string,
): Record<string, string> {
  const result: Record<string, string> = {};

  for (const line of splitLines(value)) {
    const separator = line.indexOf(":");

    if (separator <= 0) {
      throw new Error(
        `Invalid specification "${line}". Use Key: Value.`,
      );
    }

    const key = line.slice(0, separator).trim();
    const content = line.slice(separator + 1).trim();

    if (!key || !content) {
      throw new Error(
        `Invalid specification "${line}".`,
      );
    }

    if (
      ["__proto__", "constructor", "prototype"].includes(
        key,
      )
    ) {
      throw new Error(
        `Invalid specification key "${key}".`,
      );
    }

    if (Object.hasOwn(result, key)) {
      throw new Error(
        `Duplicate specification "${key}".`,
      );
    }

    result[key] = content;
  }

  return result;
}

function toTranslationPayload(
  locale: Locale,
  form: TranslationForm,
) {
  return {
    locale,
    name: form.name.trim(),
    slug: form.slug.trim(),
    shortDescription:
      form.shortDescription.trim(),
    description: form.description.trim(),
    specifications: parseSpecifications(
      form.specifications,
    ),
    applications: splitLines(
      form.applications,
    ),
    features: splitLines(form.features),
    seoTitle: form.seoTitle.trim(),
    seoDescription:
      form.seoDescription.trim(),
  };
}

function validateTranslation(
  form: TranslationForm,
  locale: Locale,
) {
  if (
    !form.name.trim() ||
    !form.slug.trim() ||
    !form.shortDescription.trim() ||
    !form.description.trim()
  ) {
    throw new Error(
      `${locale.toUpperCase()}: name, slug, short description and description are required.`,
    );
  }
}

function errorMessage(error: unknown): string {
  return error instanceof Error
    ? error.message
    : "Unexpected error.";
}

async function api(
  path: string,
  options: RequestInit = {},
): Promise<unknown> {
  const response = await fetch(
    `${getApiUrl()}${path}`,
    {
      ...options,
      credentials: "include",
      cache: "no-store",
      headers: {
        Accept: "application/json",
        ...(options.body
          ? {
              "Content-Type":
                "application/json",
            }
          : {}),
        ...options.headers,
      },
    },
  );

  if (!response.ok) {
    let message = `Request failed (${response.status})`;

    try {
      const data: unknown = await response.json();

      if (
        data &&
        typeof data === "object" &&
        "message" in data
      ) {
        const detail = data.message;

        if (typeof detail === "string") {
          message = detail;
        } else if (Array.isArray(detail)) {
          message = detail.join(", ");
        }
      }
    } catch {
      // Use HTTP error.
    }

    throw new Error(message);
  }

  if (response.status === 204) return null;

  const text = await response.text();
  return text ? JSON.parse(text) : null;
}

function arrayOf<T>(value: unknown): T[] {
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

function TranslationEditor({
  locale,
  value,
  disabled,
  onChange,
}: {
  locale: Locale;
  value: TranslationForm;
  disabled: boolean;
  onChange: (
    field: keyof TranslationForm,
    value: string,
  ) => void;
}) {
  function field(
    key: keyof TranslationForm,
    label: string,
    multiline = false,
    hint?: string,
  ) {
    return (
      <label
        className={styles.field}
        key={key}
      >
        <span>{label}</span>

        {multiline ? (
          <textarea
            value={value[key]}
            rows={key === "description" ? 5 : 3}
            disabled={disabled}
            onChange={(event) =>
              onChange(key, event.target.value)
            }
          />
        ) : (
          <input
            value={value[key]}
            disabled={disabled}
            onChange={(event) =>
              onChange(key, event.target.value)
            }
          />
        )}

        {hint && <small>{hint}</small>}
      </label>
    );
  }

  return (
    <div className={styles.translation}>
      <h3>
        {locale === "en"
          ? "English content"
          : "Nội dung tiếng Việt"}
      </h3>

      {field("name", "Product name *")}
      {field("slug", "URL slug *")}
      {field(
        "shortDescription",
        "Short description *",
        true,
      )}
      {field("description", "Description *", true)}
      {field(
        "specifications",
        "Specifications",
        true,
        "One per line: Engine: 125cc",
      )}
      {field(
        "features",
        "Features",
        true,
        "One feature per line.",
      )}
      {field(
        "applications",
        "Applications",
        true,
        "One application per line.",
      )}
      {field("seoTitle", "SEO title")}
      {field(
        "seoDescription",
        "SEO description",
        true,
      )}
    </div>
  );
}

export default function ProductsEditor({
  role,
}: {
  role: string;
}) {
  const [products, setProducts] = useState<
    ProductRecord[]
  >([]);
  const [names, setNames] = useState<
    Record<string, string>
  >({});

  const [selectedId, setSelectedId] =
    useState<string | null>(null);
  const [selectedProduct, setSelectedProduct] =
    useState<ProductRecord | null>(null);

  const [form, setForm] = useState<ProductForm>(
    blankForm,
  );
  const [locale, setLocale] =
    useState<Locale>("en");

  const [loading, setLoading] =
    useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [reload, setReload] = useState(0);

  const canDelete =
    role === "ADMIN" || role === "SUPER_ADMIN";

  const loadProducts = useCallback(
    async (signal?: AbortSignal) => {
      const [records, publicItems] =
        await Promise.all([
          api("/products/admin/all", { signal }),
          fetch(
            `${getApiUrl()}/products?locale=en`,
            {
              cache: "no-store",
              signal,
            },
          ).then(async (response) =>
            response.ok
              ? response.json()
              : [],
          ),
        ]);

      if (signal?.aborted) return;

      setProducts(
        arrayOf<ProductRecord>(records),
      );

      const map: Record<string, string> = {};

      for (const item of arrayOf<{
        productId?: string;
        name?: string;
      }>(publicItems)) {
        if (item.productId && item.name) {
          map[item.productId] = item.name;
        }
      }

      setNames(map);
    },
    [],
  );

  useEffect(() => {
    const controller = new AbortController();

    async function load() {
      setLoading(true);

      try {
        await loadProducts(controller.signal);
        if (!controller.signal.aborted) {
          setError("");
        }
      } catch (cause) {
        if (!controller.signal.aborted) {
          setError(errorMessage(cause));
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    void load();
    return () => controller.abort();
  }, [loadProducts, reload]);

  async function openProduct(id: string) {
    setBusy(true);
    setError("");
    setNotice("");

    try {
      const result = (await api(
        `/products/admin/${encodeURIComponent(id)}`,
      )) as ProductRecord;

      setSelectedProduct(result);
      setSelectedId(id);
      setForm(fromProduct(result));
      setLocale("en");
    } catch (cause) {
      setError(errorMessage(cause));
    } finally {
      setBusy(false);
    }
  }

  function createProduct() {
    setSelectedId("new");
    setSelectedProduct(null);
    setForm(blankForm());
    setLocale("en");
    setError("");
    setNotice("");
  }

  function updateMain(
    field:
      | "status"
      | "featured"
      | "sortOrder",
    value: ProductStatus | boolean | number,
  ) {
    setForm((current) => ({
      ...current,
      [field]: value,
    }));
    setNotice("");
  }

  function updateTranslation(
    field: keyof TranslationForm,
    value: string,
  ) {
    setForm((current) => ({
      ...current,
      translations: {
        ...current.translations,
        [locale]: {
          ...current.translations[locale],
          [field]: value,
        },
      },
    }));
    setNotice("");
  }

  async function chooseCover(path: string) {
    if (!path) {
      setForm((current) => ({
        ...current,
        coverMediaId: null,
        coverPath: "",
      }));
      return;
    }

    setBusy(true);
    setError("");

    try {
      const records = arrayOf<MediaRecord>(
        await api("/media/admin/all"),
      );

      const item = records.find(
        (media) => media.url === path,
      );

      if (!item) {
        throw new Error(
          "Image not found in Media Library. Choose an uploaded media image.",
        );
      }

      setForm((current) => ({
        ...current,
        coverMediaId: item.id,
        coverPath: item.url,
      }));
    } catch (cause) {
      setError(errorMessage(cause));
    } finally {
      setBusy(false);
    }
  }

  async function save() {
    if (!selectedId || busy) return;

    setBusy(true);
    setError("");
    setNotice("");

    try {
      const en = form.translations.en;
      const vi = form.translations.vi;

      if (selectedId === "new") {
        const entries: Locale[] = ["en"];

        validateTranslation(en, "en");

        const viHasContent = Object.values(vi).some(
          (value) => value.trim() !== "",
        );

        if (viHasContent) {
          validateTranslation(vi, "vi");
          entries.push("vi");
        }

        const created = (await api("/products", {
          method: "POST",
          body: JSON.stringify({
            coverMediaId:
              form.coverMediaId ?? undefined,
            status: form.status,
            featured: form.featured,
            sortOrder: form.sortOrder,
            translations: entries.map(
              (item) =>
                toTranslationPayload(
                  item,
                  form.translations[item],
                ),
            ),
          }),
        })) as ProductRecord;

        setSelectedId(created.id);
        setSelectedProduct(created);
        setForm(fromProduct(created));
        setNotice("Product created successfully.");
      } else {
        const id = encodeURIComponent(selectedId);

        await api(`/products/${id}`, {
          method: "PATCH",
          body: JSON.stringify({
            coverMediaId: form.coverMediaId,
            status: form.status,
            featured: form.featured,
            sortOrder: form.sortOrder,
          }),
        });

        const originalTranslations =
          selectedProduct?.translations ?? [];

        const existingLocales = new Set(
          originalTranslations.map((item) => item.locale),
        );

        for (const locale of ["en", "vi"] as const) {
          const values = form.translations[locale];

          if (existingLocales.has(locale)) {
            validateTranslation(values, locale);

            await api(`/products/${id}`, {
              method: "PATCH",
              body: JSON.stringify(
                toTranslationPayload(locale, values),
              ),
            });

            continue;
          }

          const hasContent = Object.values(values).some(
            (value) => value.trim() !== "",
          );

          if (!hasContent) continue;

          validateTranslation(values, locale);

          await api(
            `/products/admin/${id}/translations`,
            {
              method: "POST",
              body: JSON.stringify(
                toTranslationPayload(locale, values),
              ),
            },
          );
        }

        const updated = (await api(
          `/products/admin/${id}`,
        )) as ProductRecord;

        setSelectedProduct(updated);
        setForm(fromProduct(updated));
        setNotice("Product updated successfully.");
      }

      setReload((value) => value + 1);
    } catch (cause) {
      setError(
        `${errorMessage(cause)} Some earlier updates may already have been saved; reload the product before retrying.`,
      );
    } finally {
      setBusy(false);
    }
  }

  async function remove() {
    if (
      !selectedId ||
      selectedId === "new" ||
      !canDelete ||
      busy
    ) {
      return;
    }

    if (
      !window.confirm(
        "Delete this product permanently? This action cannot be undone.",
      )
    ) {
      return;
    }

    setBusy(true);
    setError("");

    try {
      await api(
        `/products/${encodeURIComponent(selectedId)}`,
        { method: "DELETE" },
      );

      setSelectedId(null);
      setSelectedProduct(null);
      setForm(blankForm());
      setReload((value) => value + 1);
      setNotice("Product deleted successfully.");
    } catch (cause) {
      setError(errorMessage(cause));
    } finally {
      setBusy(false);
    }
  }

  const existingLocales = new Set(
    selectedProduct?.translations?.map(
      (item) => item.locale,
    ) ?? [],
  );

  const languageEditable = true;

  return (
    <div className={styles.root}>
      <header className={styles.heading}>
        <div>
          <p className={styles.eyebrow}>
            PRODUCT MANAGEMENT
          </p>
          <h1>Products</h1>
          <p>
            Manage product information, images,
            translations and publication.
          </p>
        </div>

        <button
          type="button"
          className={styles.primary}
          onClick={createProduct}
          disabled={busy}
        >
          + Add product
        </button>
      </header>

      {error && (
        <div className={styles.error} role="alert">
          {error}
        </div>
      )}

      {notice && (
        <div
          className={styles.success}
          role="status"
        >
          {notice}
        </div>
      )}

      {selectedId === null ? (
        <div className={styles.list}>
          {loading ? (
            <p>Loading products...</p>
          ) : products.length === 0 ? (
            <p>No products yet.</p>
          ) : (
            products.map((product) => (
              <button
                key={product.id}
                type="button"
                className={styles.listItem}
                disabled={busy}
                onClick={() =>
                  void openProduct(product.id)
                }
              >
                <span>
                  <strong>
                    {names[product.id] ||
                      `Product ${product.id.slice(0, 8)}`}
                  </strong>
                  <small>{product.id}</small>
                </span>

                <span
                  className={styles.status}
                >
                  {product.status}
                </span>

                <span aria-hidden="true">Edit →</span>
              </button>
            ))
          )}
        </div>
      ) : (
        <div className={styles.editor}>
          <div className={styles.editorTop}>
            <button
              type="button"
              className={styles.back}
              onClick={() => {
                setSelectedId(null);
                setSelectedProduct(null);
                setError("");
              }}
              disabled={busy}
            >
              ← All products
            </button>

            <strong>
              {selectedId === "new"
                ? "New product"
                : "Edit product"}
            </strong>
          </div>

          <div className={styles.controls}>
            <label className={styles.field}>
              <span>Status</span>
              <select
                value={form.status}
                disabled={busy}
                onChange={(event) =>
                  updateMain(
                    "status",
                    event.target
                      .value as ProductStatus,
                  )
                }
              >
                {statusOptions.map((item) => (
                  <option key={item}>
                    {item}
                  </option>
                ))}
              </select>
            </label>

            <label className={styles.field}>
              <span>Sort order</span>
              <input
                type="number"
                min={0}
                value={form.sortOrder}
                disabled={busy}
                onChange={(event) =>
                  updateMain(
                    "sortOrder",
                    Math.max(
                      0,
                      Number(event.target.value) || 0,
                    ),
                  )
                }
              />
            </label>

            <label className={styles.checkbox}>
              <input
                type="checkbox"
                checked={form.featured}
                disabled={busy}
                onChange={(event) =>
                  updateMain(
                    "featured",
                    event.target.checked,
                  )
                }
              />
              Featured product
            </label>
          </div>

          <div className={styles.mediaSection}>
            <h2>Product cover image</h2>
            <p>
              This image appears in the Products
              catalog and Product Detail.
            </p>

            <MediaPicker
              value={form.coverPath}
              disabled={busy}
              onChange={(path) =>
                void chooseCover(path)
              }
            />
          </div>

          <div className={styles.languageTabs}>
            <button
              type="button"
              className={
                locale === "en"
                  ? styles.activeLanguage
                  : ""
              }
              onClick={() => setLocale("en")}
            >
              English
            </button>

            <button
              type="button"
              className={
                locale === "vi"
                  ? styles.activeLanguage
                  : ""
              }
              onClick={() => setLocale("vi")}
            >
              Tiếng Việt
            </button>
          </div>

          {selectedId !== "new" &&
            !existingLocales.has(locale) && (
              <p className={styles.warning}>
                This product does not have a{" "}
                {locale.toUpperCase()} translation yet.
                Complete the required fields and click
                Save changes to add it. The product will
                then become visible in that language
                if its status is PUBLISHED.
              </p>
            )}

          <TranslationEditor
            locale={locale}
            value={form.translations[locale]}
            disabled={busy || !languageEditable}
            onChange={updateTranslation}
          />

          <div className={styles.actions}>
            <button
              type="button"
              className={styles.primary}
              disabled={busy}
              onClick={() => void save()}
            >
              {busy
                ? "Saving..."
                : selectedId === "new"
                  ? "Create product"
                  : "Save changes"}
            </button>

            {selectedId !== "new" && canDelete && (
              <button
                type="button"
                className={styles.danger}
                disabled={busy}
                onClick={() => void remove()}
              >
                Delete product
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
