
"use client";

import { useCallback, useEffect, useState } from "react";
import { getApiUrl } from "../../lib/products";
import MediaPicker from "./media-picker";
import styles from "./news-editor.module.css";

type Locale = "en" | "vi";
type Status = "DRAFT" | "PUBLISHED" | "ARCHIVED";

type Translation = {
  locale: Locale;
  title: string;
  slug: string;
  excerpt: string;
  content: string;
  seoTitle: string | null;
  seoDescription: string | null;
};

type NewsRecord = {
  id: string;
  status: Status;
  featured: boolean;
  coverMediaId: string | null;
  coverMedia?: {
    id: string;
    url: string;
  } | null;
  translations?: Translation[];
  publishedAt?: string | null;
  createdAt?: string;
};

type FormTranslation = {
  title: string;
  slug: string;
  excerpt: string;
  content: string;
  seoTitle: string;
  seoDescription: string;
};

type FormData = {
  status: Status;
  featured: boolean;
  coverMediaId: string | null;
  coverPath: string;
  en: FormTranslation;
  vi: FormTranslation;
};

type Media = {
  id: string;
  url: string;
};

const statuses: Status[] = [
  "DRAFT",
  "PUBLISHED",
  "ARCHIVED",
];

function blankTranslation(): FormTranslation {
  return {
    title: "",
    slug: "",
    excerpt: "",
    content: "",
    seoTitle: "",
    seoDescription: "",
  };
}

function blankForm(): FormData {
  return {
    status: "DRAFT",
    featured: false,
    coverMediaId: null,
    coverPath: "",
    en: blankTranslation(),
    vi: blankTranslation(),
  };
}

function fillTranslation(
  value?: Translation,
): FormTranslation {
  return {
    title: value?.title ?? "",
    slug: value?.slug ?? "",
    excerpt: value?.excerpt ?? "",
    content: value?.content ?? "",
    seoTitle: value?.seoTitle ?? "",
    seoDescription: value?.seoDescription ?? "",
  };
}

function fillForm(news: NewsRecord): FormData {
  return {
    status: news.status,
    featured: news.featured,
    coverMediaId: news.coverMediaId,
    coverPath: news.coverMedia?.url ?? "",
    en: fillTranslation(
      news.translations?.find(
        (item) => item.locale === "en",
      ),
    ),
    vi: fillTranslation(
      news.translations?.find(
        (item) => item.locale === "vi",
      ),
    ),
  };
}

function hasContent(value: FormTranslation): boolean {
  return Object.values(value).some(
    (item) => item.trim().length > 0,
  );
}

function validate(
  value: FormTranslation,
  locale: Locale,
) {
  if (
    !value.title.trim() ||
    !value.slug.trim() ||
    !value.excerpt.trim() ||
    !value.content.trim()
  ) {
    throw new Error(
      `${locale.toUpperCase()}: title, slug, excerpt and content are required.`,
    );
  }
}

function translationPayload(
  locale: Locale,
  form: FormTranslation,
) {
  return {
    locale,
    title: form.title.trim(),
    slug: form.slug.trim(),
    excerpt: form.excerpt.trim(),
    content: form.content,
    seoTitle: form.seoTitle.trim(),
    seoDescription: form.seoDescription.trim(),
  };
}

function unwrap<T>(value: unknown): T[] {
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

async function request(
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
          ? { "Content-Type": "application/json" }
          : {}),
        ...options.headers,
      },
    },
  );

  if (!response.ok) {
    let message = `HTTP ${response.status}`;

    try {
      const body: unknown = await response.json();

      if (
        body &&
        typeof body === "object" &&
        "message" in body
      ) {
        if (typeof body.message === "string") {
          message = body.message;
        } else if (Array.isArray(body.message)) {
          message = body.message.join(", ");
        }
      }
    } catch {
      // Keep HTTP status.
    }

    throw new Error(message);
  }

  if (response.status === 204) return null;

  const text = await response.text();
  return text ? JSON.parse(text) : null;
}

function errorText(error: unknown) {
  return error instanceof Error
    ? error.message
    : "Something went wrong.";
}

export default function NewsEditor({
  role,
}: {
  role: string;
}) {
  const [items, setItems] = useState<NewsRecord[]>([]);
  const [selected, setSelected] = useState<string | null>(
    null,
  );
  const [original, setOriginal] =
    useState<NewsRecord | null>(null);
  const [form, setForm] = useState<FormData>(blankForm);
  const [locale, setLocale] = useState<Locale>("en");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [revision, setRevision] = useState(0);

  const canDelete =
    role === "ADMIN" || role === "SUPER_ADMIN";

  const reload = useCallback(async (
    signal?: AbortSignal,
  ) => {
    const result = await request(
      "/news/admin/all",
      { signal },
    );

    if (!signal?.aborted) {
      setItems(unwrap<NewsRecord>(result));
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();

    async function load() {
      setLoading(true);

      try {
        await reload(controller.signal);
        if (!controller.signal.aborted) {
          setError("");
        }
      } catch (cause) {
        if (!controller.signal.aborted) {
          setError(errorText(cause));
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    void load();
    return () => controller.abort();
  }, [reload, revision]);

  async function openNews(id: string) {
    if (busy) return;

    setBusy(true);
    setError("");
    setNotice("");

    try {
      const result = (await request(
        `/news/admin/${encodeURIComponent(id)}`,
      )) as NewsRecord;

      setOriginal(result);
      setSelected(id);
      setForm(fillForm(result));
      setLocale("en");
    } catch (cause) {
      setError(errorText(cause));
    } finally {
      setBusy(false);
    }
  }

  function createNews() {
    setSelected("new");
    setOriginal(null);
    setForm(blankForm());
    setLocale("en");
    setError("");
    setNotice("");
  }

  function updateTranslation(
    field: keyof FormTranslation,
    value: string,
  ) {
    setForm((current) => ({
      ...current,
      [locale]: {
        ...current[locale],
        [field]: value,
      },
    }));
    setNotice("");
  }

  async function chooseImage(path: string) {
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
      const media = unwrap<Media>(
        await request("/media/admin/all"),
      );

      const match = media.find(
        (item) => item.url === path,
      );

      if (!match) {
        throw new Error(
          "Selected image was not found in Media Library.",
        );
      }

      setForm((current) => ({
        ...current,
        coverMediaId: match.id,
        coverPath: match.url,
      }));
    } catch (cause) {
      setError(errorText(cause));
    } finally {
      setBusy(false);
    }
  }

  async function save() {
    if (!selected || busy) return;

    setBusy(true);
    setError("");
    setNotice("");

    try {
      if (selected === "new") {
        validate(form.en, "en");

        const translations = [
          translationPayload("en", form.en),
        ];

        if (hasContent(form.vi)) {
          validate(form.vi, "vi");
          translations.push(
            translationPayload("vi", form.vi),
          );
        }

        const created = (await request("/news", {
          method: "POST",
          body: JSON.stringify({
            status: form.status,
            featured: form.featured,
            ...(form.coverMediaId
              ? { coverMediaId: form.coverMediaId }
              : {}),
            translations,
          }),
        })) as NewsRecord;

        const complete = (await request(
          `/news/admin/${created.id}`,
        )) as NewsRecord;

        setOriginal(complete);
        setSelected(complete.id);
        setForm(fillForm(complete));
        setNotice("News article created.");
      } else {
        const id = encodeURIComponent(selected);

        await request(`/news/${id}`, {
          method: "PATCH",
          body: JSON.stringify({
            status: form.status,
            featured: form.featured,
            coverMediaId: form.coverMediaId,
          }),
        });

        const existing = new Set(
          original?.translations?.map(
            (item) => item.locale,
          ) ?? [],
        );

        for (const language of ["en", "vi"] as const) {
          if (!existing.has(language)) {
            continue;
          }

          const content = form[language];
          validate(content, language);

          await request(`/news/${id}`, {
            method: "PATCH",
            body: JSON.stringify(
              translationPayload(language, content),
            ),
          });
        }

        const updated = (await request(
          `/news/admin/${id}`,
        )) as NewsRecord;

        setOriginal(updated);
        setForm(fillForm(updated));
        setNotice("News article updated.");
      }

      setRevision((value) => value + 1);
    } catch (cause) {
      setError(
        `${errorText(cause)} If several updates were submitted, reload the article before retrying.`,
      );
    } finally {
      setBusy(false);
    }
  }

  async function remove() {
    if (
      !selected ||
      selected === "new" ||
      !canDelete ||
      busy
    ) {
      return;
    }

    if (
      !window.confirm(
        "Delete this news article permanently?",
      )
    ) {
      return;
    }

    setBusy(true);
    setError("");

    try {
      await request(
        `/news/${encodeURIComponent(selected)}`,
        { method: "DELETE" },
      );

      setSelected(null);
      setOriginal(null);
      setForm(blankForm());
      setRevision((value) => value + 1);
      setNotice("News article deleted.");
    } catch (cause) {
      setError(errorText(cause));
    } finally {
      setBusy(false);
    }
  }

  const current = form[locale];
  const existingLocale =
    selected === "new" ||
    Boolean(
      original?.translations?.some(
        (item) => item.locale === locale,
      ),
    );

  function formField(
    field: keyof FormTranslation,
    label: string,
    multiline = false,
  ) {
    return (
      <label className={styles.field}>
        <span>{label}</span>

        {multiline ? (
          <textarea
            value={current[field]}
            rows={field === "content" ? 10 : 4}
            disabled={busy || !existingLocale}
            onChange={(event) =>
              updateTranslation(field, event.target.value)
            }
          />
        ) : (
          <input
            value={current[field]}
            disabled={busy || !existingLocale}
            onChange={(event) =>
              updateTranslation(field, event.target.value)
            }
          />
        )}
      </label>
    );
  }

  return (
    <div className={styles.root}>
      <header className={styles.heading}>
        <div>
          <p className={styles.eyebrow}>
            CONTENT MANAGEMENT
          </p>
          <h1>News</h1>
          <p>
            Create articles, edit translations,
            manage images and publication.
          </p>
        </div>

        <button
          type="button"
          className={styles.primary}
          onClick={createNews}
          disabled={busy}
        >
          + Add article
        </button>
      </header>

      {error && (
        <p className={styles.error} role="alert">
          {error}
        </p>
      )}

      {notice && (
        <p className={styles.success} role="status">
          {notice}
        </p>
      )}

      {selected === null ? (
        <div className={styles.list}>
          {loading ? (
            <p>Loading articles...</p>
          ) : items.length === 0 ? (
            <p>No articles found.</p>
          ) : (
            items.map((item) => (
              <button
                key={item.id}
                type="button"
                className={styles.listItem}
                onClick={() =>
                  void openNews(item.id)
                }
                disabled={busy}
              >
                <span>
                  <strong>
                    {item.translations?.find(
                      (translation) =>
                        translation.locale === "en",
                    )?.title ??
                      item.translations?.[0]?.title ??
                      `Article ${item.id.slice(0, 8)}`}
                  </strong>
                  <small>{item.id}</small>
                </span>

                <span className={styles.status}>
                  {item.status}
                </span>

                <span>Edit →</span>
              </button>
            ))
          )}
        </div>
      ) : (
        <div className={styles.editor}>
          <div className={styles.editorTop}>
            <button
              type="button"
              className={styles.secondary}
              onClick={() => {
                setSelected(null);
                setOriginal(null);
                setError("");
              }}
              disabled={busy}
            >
              ← All articles
            </button>

            <h2>
              {selected === "new"
                ? "New article"
                : "Edit article"}
            </h2>
          </div>

          <div className={styles.controls}>
            <label className={styles.field}>
              <span>Status</span>
              <select
                value={form.status}
                disabled={busy}
                onChange={(event) =>
                  setForm((current) => ({
                    ...current,
                    status:
                      event.target.value as Status,
                  }))
                }
              >
                {statuses.map((status) => (
                  <option key={status}>
                    {status}
                  </option>
                ))}
              </select>
            </label>

            <label className={styles.checkbox}>
              <input
                type="checkbox"
                checked={form.featured}
                disabled={busy}
                onChange={(event) =>
                  setForm((current) => ({
                    ...current,
                    featured: event.target.checked,
                  }))
                }
              />
              Featured article
            </label>
          </div>

          <section className={styles.mediaSection}>
            <h3>Cover image</h3>
            <p>
              Select the image used in the News list
              and article detail.
            </p>

            <MediaPicker
              value={form.coverPath}
              disabled={busy}
              onChange={(path) =>
                void chooseImage(path)
              }
            />
          </section>

          <div className={styles.languageTabs}>
            {(["en", "vi"] as const).map(
              (language) => (
                <button
                  key={language}
                  type="button"
                  className={
                    locale === language
                      ? styles.activeLanguage
                      : ""
                  }
                  onClick={() => setLocale(language)}
                >
                  {language === "en"
                    ? "English"
                    : "Tiếng Việt"}
                </button>
              ),
            )}
          </div>

          {!existingLocale && (
            <p className={styles.warning}>
              This article has no{" "}
              {locale.toUpperCase()} translation.
              The existing News API needs a separate
              add-translation endpoint before this
              language can be edited.
            </p>
          )}

          <div className={styles.fields}>
            {formField("title", "Title *")}
            {formField("slug", "URL slug *")}
            {formField("excerpt", "Excerpt *", true)}
            {formField("content", "Article content *", true)}
            {formField("seoTitle", "SEO title")}
            {formField(
              "seoDescription",
              "SEO description",
              true,
            )}
          </div>

          <div className={styles.actions}>
            <button
              type="button"
              className={styles.primary}
              disabled={busy}
              onClick={() => void save()}
            >
              {busy
                ? "Saving..."
                : selected === "new"
                  ? "Create article"
                  : "Save changes"}
            </button>

            {selected !== "new" && canDelete && (
              <button
                type="button"
                className={styles.danger}
                disabled={busy}
                onClick={() => void remove()}
              >
                Delete article
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
