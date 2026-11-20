
"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { getApiUrl } from "../../lib/products";
import {
  EDITOR_FIELD_LABELS,
  EDITOR_PAGES,
  getEditableContent,
  type EditorContent,
  type EditorLocale,
  type EditorPage,
  type EditorSection,
} from "../../lib/site-editor-defaults";
import SiteHistory, {
  type ContentVersion,
} from "./site-history";
import MediaPicker from "./media-picker";
import styles from "./admin.module.css";

type ContentRecord = {
  id: string;
  pageKey: string;
  sectionKey: string;
  locale: EditorLocale;
  draft: EditorContent;
  published: EditorContent | null;
  publishedAt: string | null;
  updatedAt: string;
  history?: ContentVersion[];
};

type Props = {
  role: string;
};

const pageLinks: Record<EditorPage, string> = {
  home: "/",
  about: "/about",
  markets: "/markets",
  contact: "/contact",
  products: "/products",
  news: "/news",
  footer: "/",
};

const longFields = new Set(["description", "title"]);

function getError(error: unknown): string {
  return error instanceof Error
    ? error.message
    : "An unexpected error occurred.";
}

async function request(
  path: string,
  options: RequestInit = {},
): Promise<unknown> {
  const response = await fetch(`${getApiUrl()}${path}`, {
    ...options,
    credentials: "include",
    headers: {
      Accept: "application/json",
      ...(options.body
        ? { "Content-Type": "application/json" }
        : {}),
      ...options.headers,
    },
  });

  if (!response.ok) {
    let message = `Request failed (${response.status})`;

    try {
      const payload: unknown = await response.json();

      if (
        payload &&
        typeof payload === "object" &&
        "message" in payload
      ) {
        const detail = payload.message;

        if (typeof detail === "string") {
          message = detail;
        } else if (Array.isArray(detail)) {
          message = detail.join(", ");
        }
      }
    } catch {
      // Keep the HTTP status message.
    }

    throw new Error(message);
  }

  const text = await response.text();
  return text ? JSON.parse(text) : null;
}

function getRecord(
  records: ContentRecord[],
  sectionKey: string,
): ContentRecord | undefined {
  return records.find(
    (record) => record.sectionKey === sectionKey,
  );
}

function buildEditor(
  section: EditorSection,
  locale: EditorLocale,
  record?: ContentRecord,
): EditorContent {
  return getEditableContent(
    section,
    locale,
    record?.published,
    record?.draft,
  );
}

function isModified(
  editor: EditorContent,
  original: EditorContent,
  section: EditorSection,
): boolean {
  return Object.keys(section.defaults).some(
    (field) =>
      (editor[field] ?? "") !==
      (original[field] ?? ""),
  );
}

function normalizeContent(
  content: EditorContent,
  section: EditorSection,
): EditorContent {
  return Object.fromEntries(
    Object.keys(section.defaults).map((field) => [
      field,
      content[field] ?? "",
    ]),
  );
}

function formatDate(value: string | null) {
  if (!value) return "Not published";

  const date = new Date(value);

  return Number.isNaN(date.getTime())
    ? value
    : date.toLocaleString();
}

export default function SiteEditor({ role }: Props) {
  const [page, setPage] = useState<EditorPage>("home");
  const [locale, setLocale] =
    useState<EditorLocale>("en");
  const [sectionKey, setSectionKey] =
    useState("hero");

  const [records, setRecords] =
    useState<ContentRecord[]>([]);

  const [editor, setEditor] =
    useState<EditorContent>(() =>
      getEditableContent(
        EDITOR_PAGES.home[0],
        "en",
      ),
    );

  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [preview, setPreview] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const availableSections = EDITOR_PAGES[page];
  const section =
    availableSections.find(
      (item) => item.key === sectionKey,
    ) ?? availableSections[0];

  const record = getRecord(records, section.key);
  const original = buildEditor(section, locale, record);
  const modified = isModified(editor, original, section);

  const canPublish =
    role === "ADMIN" || role === "SUPER_ADMIN";

  useEffect(() => {
    const controller = new AbortController();

    async function load() {
      try {
        const data = await request(
          `/site-content/admin/page/${page}?locale=${locale}`,
          { signal: controller.signal },
        );

        if (controller.signal.aborted) return;

        if (!Array.isArray(data)) {
          throw new Error("Invalid CMS response.");
        }

        const loaded = data as ContentRecord[];
        const firstSection = EDITOR_PAGES[page][0];

        setRecords(loaded);
        setSectionKey(firstSection.key);
        setEditor(
          buildEditor(
            firstSection,
            locale,
            getRecord(loaded, firstSection.key),
          ),
        );
        setError("");
      } catch (cause) {
        if (!controller.signal.aborted) {
          setError(getError(cause));
          setRecords([]);
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    void load();

    return () => controller.abort();
  }, [page, locale]);

  function confirmDiscard(): boolean {
    return (
      !modified ||
      window.confirm(
        "You have unsaved changes. Discard them?",
      )
    );
  }

  function changePage(next: EditorPage) {
    if (next === page || !confirmDiscard()) return;

    setLoading(true);
    setPage(next);
    setSectionKey("hero");
    setRecords([]);
    setEditor(
      getEditableContent(
        EDITOR_PAGES[next][0],
        locale,
      ),
    );
    setPreview(false);
    setError("");
    setNotice("");
  }

  function changeLocale(next: EditorLocale) {
    if (next === locale || !confirmDiscard()) return;

    setLoading(true);
    setLocale(next);
    setSectionKey("hero");
    setRecords([]);
    setEditor(
      getEditableContent(
        EDITOR_PAGES[page][0],
        next,
      ),
    );
    setPreview(false);
    setError("");
    setNotice("");
  }

  function changeSection(next: string) {
    if (next === sectionKey || !confirmDiscard()) {
      return;
    }

    const target = availableSections.find(
      (item) => item.key === next,
    );

    if (!target) return;

    setSectionKey(next);
    setEditor(
      buildEditor(
        target,
        locale,
        getRecord(records, next),
      ),
    );
    setError("");
    setNotice("");
    setPreview(false);
  }

  function changeField(field: string, value: string) {
    setEditor((current) => ({
      ...current,
      [field]: value,
    }));
    setNotice("");
  }

  function replaceRecord(updated: ContentRecord) {
    setRecords((current) => [
      ...current.filter(
        (item) => item.sectionKey !== updated.sectionKey,
      ),
      updated,
    ]);

    setEditor(
      buildEditor(section, locale, updated),
    );
  }

  async function saveDraft() {
    if (loading || busy) return;

    setBusy(true);
    setError("");
    setNotice("");

    try {
      const updated = (await request(
        `/site-content/admin/${page}/${section.key}/${locale}`,
        {
          method: "PUT",
          body: JSON.stringify({
            content: normalizeContent(editor, section),
          }),
        },
      )) as ContentRecord;

      replaceRecord(updated);
      setNotice(
        "Draft saved. Your public website has not changed.",
      );
    } catch (cause) {
      setError(getError(cause));
    } finally {
      setBusy(false);
    }
  }

  async function changePublication(
    action: "publish" | "unpublish",
  ) {
    if (
      loading ||
      busy ||
      !canPublish ||
      !record
    ) {
      return;
    }

    if (modified) {
      setError(
        "Save your draft before changing publication.",
      );
      return;
    }

    if (
      action === "unpublish" &&
      !window.confirm(
        "Unpublish this section? The website will use its default content.",
      )
    ) {
      return;
    }

    setBusy(true);
    setError("");
    setNotice("");

    try {
      const updated = (await request(
        `/site-content/admin/${page}/${section.key}/${locale}/${action}`,
        { method: "POST" },
      )) as ContentRecord;

      replaceRecord(updated);
      setNotice(
        action === "publish"
          ? "Published successfully. Reload the website to see the change."
          : "Unpublished successfully. The default website content will appear.",
      );
    } catch (cause) {
      setError(getError(cause));
    } finally {
      setBusy(false);
    }
  }

  const publishedPreview = getEditableContent(
    section,
    locale,
    record?.published,
  );

  const displayedSource = record?.published
    ? "Published CMS content"
    : locale === "en"
      ? "Website defaults"
      : "No Vietnamese content configured";

  return (
    <div className={styles.cms}>
      <div className={styles.cmsToolbar}>
        <div>
          <p className={styles.eyebrow}>
            CONTENT MANAGEMENT
          </p>
          <h1>Site Editor</h1>
          <p className={styles.cmsSubtitle}>
            Edit your website content without changing
            the page layout or transitions.
          </p>
        </div>

        <Link
          href={pageLinks[page]}
          target="_blank"
          rel="noopener noreferrer"
          className={styles.viewButton}
        >
          Open website ↗
        </Link>
      </div>

      <div className={styles.cmsFilters}>
        <label>
          Page
          <select
            value={page}
            disabled={busy}
            onChange={(event) =>
              changePage(
                event.target.value as EditorPage,
              )
            }
          >
            <option value="home">Home</option>
            <option value="about">About</option>
            <option value="markets">Markets</option>
            <option value="contact">Contact</option>
            <option value="products">Products</option>
            <option value="news">News</option>
            <option value="footer">Footer (global)</option>
          </select>
        </label>

        <label>
          Language
          <select
            value={locale}
            disabled={busy}
            onChange={(event) =>
              changeLocale(
                event.target.value as EditorLocale,
              )
            }
          >
            <option value="en">English</option>
            <option value="vi">Tiếng Việt</option>
          </select>
        </label>
      </div>

      <div className={styles.cmsLayout}>
        <aside className={styles.sectionList}>
          <h2>Page sections</h2>

          {availableSections.map((item) => {
            const current = getRecord(
              records,
              item.key,
            );

            return (
              <button
                key={item.key}
                type="button"
                className={
                  sectionKey === item.key
                    ? styles.sectionActive
                    : ""
                }
                onClick={() =>
                  changeSection(item.key)
                }
                disabled={loading || busy}
              >
                <span>{item.label}</span>
                <small>
                  {current?.published
                    ? "Published"
                    : current
                      ? "Draft only"
                      : "Website default"}
                </small>
              </button>
            );
          })}
        </aside>

        <div className={styles.editorPanel}>
          <div className={styles.editorHeading}>
            <div>
              <p className={styles.eyebrow}>
                {page.toUpperCase()} /{" "}
                {section.key.toUpperCase()} /{" "}
                {locale.toUpperCase()}
              </p>

              <h2>{section.label}</h2>
            </div>

            <span
              className={
                record?.published
                  ? styles.published
                  : styles.draftStatus
              }
            >
              {record?.published
                ? "Published"
                : "Not published"}
            </span>
          </div>

          {error && (
            <p className={styles.error} role="alert">
              {error}
            </p>
          )}

          {notice && (
            <p
              className={styles.success}
              role="status"
            >
              {notice}
            </p>
          )}

          {loading ? (
            <p>Loading content...</p>
          ) : (
            <>
              <div className={styles.publicationInfo}>
                <div>
                  <h3>Current website content</h3>
                  <p>
                    Source: {displayedSource}.
                    {" "}
                    {record?.publishedAt
                      ? `Published ${formatDate(
                          record.publishedAt,
                        )}.`
                      : "No CMS publication yet."}
                  </p>
                </div>
              </div>

              <div className={styles.publishedContent}>
                {Object.keys(section.defaults).map(
                  (field) => (
                    <div key={field}>
                      <small>
                        {EDITOR_FIELD_LABELS[field] ??
                          field}
                      </small>
                      <p>
                        {publishedPreview[field] ||
                          "(empty)"}
                      </p>
                    </div>
                  ),
                )}
              </div>

              <div className={styles.publicationInfo}>
                <div>
                  <h3>Edit content</h3>
                  <p>
                    The fields below start with
                    existing content, so you can
                    see what you are changing.
                  </p>
                </div>
              </div>

              <div className={styles.fieldGrid}>
                {Object.keys(section.defaults).map(
                  (field) => (
                    <label
                      key={field}
                      className={styles.editorField}
                    >
                      <span>
                        {EDITOR_FIELD_LABELS[field] ??
                          field}
                      </span>

                      {field === "backgroundImage" ? (
                        <MediaPicker
                          value={editor[field] ?? ""}
                          onChange={(value) =>
                            changeField(field, value)
                          }
                          disabled={busy}
                        />
                      ) : longFields.has(field) ? (
                        <textarea
                          rows={
                            field === "description"
                              ? 5
                              : 2
                          }
                          value={editor[field] ?? ""}
                          onChange={(event) =>
                            changeField(
                              field,
                              event.target.value,
                            )
                          }
                        />
                      ) : (
                        <input
                          type="text"
                          value={editor[field] ?? ""}
                          onChange={(event) =>
                            changeField(
                              field,
                              event.target.value,
                            )
                          }
                        />
                      )}

                      {field === "backgroundImage" && (
                        <small>
                          Leave empty to keep the
                          existing Figma background.
                          Image selection will be
                          added through Media Library.
                        </small>
                      )}
                    </label>
                  ),
                )}
              </div>

              <div className={styles.editorActions}>
                <button
                  type="button"
                  className={styles.secondaryButton}
                  onClick={() =>
                    setPreview((value) => !value)
                  }
                >
                  {preview
                    ? "Hide preview"
                    : "Preview draft"}
                </button>

                <button
                  type="button"
                  className={styles.secondaryButton}
                  onClick={() => {
                    setEditor(original);
                    setError("");
                    setNotice("");
                  }}
                  disabled={!modified || busy}
                >
                  Reset changes
                </button>

                <button
                  type="button"
                  className={styles.primaryButton}
                  onClick={() => void saveDraft()}
                  disabled={busy}
                >
                  {busy
                    ? "Saving..."
                    : "Save Draft"}
                </button>

                {canPublish && (
                  <button
                    type="button"
                    className={styles.publishButton}
                    onClick={() =>
                      void changePublication(
                        "publish",
                      )
                    }
                    disabled={
                      busy ||
                      modified ||
                      !record
                    }
                  >
                    Publish
                  </button>
                )}
              </div>

              {modified && (
                <p className={styles.unsaved}>
                  Unsaved changes. Save Draft
                  before publishing.
                </p>
              )}

              {preview && (
                <div className={styles.preview}>
                  <div
                    className={styles.previewHeader}
                  >
                    <strong>Draft preview</strong>
                    <small>
                      Content preview, not a live
                      page preview.
                    </small>
                  </div>

                  <div
                    className={styles.previewBody}
                  >
                    {Object.keys(
                      section.defaults,
                    ).map((field) => (
                      <div key={field}>
                        <small>
                          {EDITOR_FIELD_LABELS[
                            field
                          ] ?? field}
                        </small>

                        <p>
                          {editor[field] ||
                            "(empty)"}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
              <SiteHistory
                key={`${page}:${section.key}:${locale}`}
                page={page}
                section={section.key}
                locale={locale}
                history={record?.history ?? []}
                busy={busy}
                unsaved={modified}
                onError={setError}
                onRestored={(result) => {
                  const restored =
                    result as unknown as ContentRecord;

                  replaceRecord(restored);
                  setError("");
                  setNotice(
                    "Version restored to Draft. Publish when ready.",
                  );
                }}
              />


              <div
                className={styles.publicationInfo}
              >
                <div>
                  <h3>Publication controls</h3>
                  <p>
                    Draft changes do not affect
                    visitors until you publish.
                  </p>
                </div>

                {record?.published &&
                  canPublish && (
                    <button
                      type="button"
                      className={styles.dangerButton}
                      onClick={() =>
                        void changePublication(
                          "unpublish",
                        )
                      }
                      disabled={busy || modified}
                    >
                      Unpublish
                    </button>
                  )}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
