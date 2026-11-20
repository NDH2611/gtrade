
"use client";

import {
  useEffect,
  useState,
  type FormEvent,
} from "react";
import Link from "next/link";
import { getApiUrl } from "../../lib/products";
import styles from "./admin.module.css";

type AdminUser = {
  id: string;
  email: string;
  role: string;
};

type Lead = {
  id: string;
  name: string;
  email: string;
  company?: string | null;
  phone?: string | null;
  country?: string | null;
  message: string;
  source?: string | null;
  productId?: string | null;
  status: string;
  createdAt?: string;
};

type Tab = "site" | "leads" | "products" | "news" | "media";
type PageKey = "home" | "about" | "markets";
type Locale = "en" | "vi";

type Content = Record<string, string>;

type ContentRecord = {
  id: string;
  pageKey: string;
  sectionKey: string;
  locale: Locale;
  draft: Content;
  published: Content | null;
  publishedAt: string | null;
  updatedAt: string;
};

type SectionDefinition = {
  key: string;
  label: string;
  fields: string[];
};

const endpoints: Record<Exclude<Tab, "site">, string> = {
  leads: "/leads/admin/all",
  products: "/products/admin/all",
  news: "/news/admin/all",
  media: "/media/admin/all",
};

const leadStatuses = [
  "NEW",
  "CONTACTED",
  "QUALIFIED",
  "CLOSED",
  "SPAM",
];

const sectionFields = {
  hero: [
    "eyebrow",
    "title",
    "description",
    "buttonText",
    "buttonHref",
    "backgroundImage",
  ],
  sourcing: ["title", "description"],
  supplyChain: ["title", "description"],
  distribution: ["title", "description"],
  tradeAdvisory: ["title", "description"],
  about: [
    "eyebrow",
    "title",
    "description",
    "buttonText",
    "buttonHref",
  ],
  products: ["eyebrow", "title", "description"],
  markets: [
    "eyebrow",
    "title",
    "description",
    "buttonText",
    "buttonHref",
    "backgroundImage",
  ],
  cta: [
    "eyebrow",
    "title",
    "buttonText",
    "buttonHref",
    "backgroundImage",
  ],
};

const sections: Record<PageKey, SectionDefinition[]> = {
  home: [
    {
      key: "hero",
      label: "Hero",
      fields: sectionFields.hero,
    },
    {
      key: "sourcing",
      label: "Sourcing",
      fields: sectionFields.sourcing,
    },
    {
      key: "supplyChain",
      label: "Supply Chain",
      fields: sectionFields.supplyChain,
    },
    {
      key: "distribution",
      label: "Distribution",
      fields: sectionFields.distribution,
    },
    {
      key: "tradeAdvisory",
      label: "Trade Advisory",
      fields: sectionFields.tradeAdvisory,
    },
    {
      key: "about",
      label: "About",
      fields: sectionFields.about,
    },
    {
      key: "products",
      label: "Products",
      fields: sectionFields.products,
    },
    {
      key: "markets",
      label: "Markets",
      fields: sectionFields.markets,
    },
    {
      key: "cta",
      label: "Contact CTA",
      fields: sectionFields.cta,
    },
  ],
  about: [
    {
      key: "hero",
      label: "Hero",
      fields: ["eyebrow", "title", "description"],
    },
    {
      key: "introduction",
      label: "Introduction",
      fields: ["eyebrow", "title", "description"],
    },
    {
      key: "capabilities",
      label: "Capabilities",
      fields: ["eyebrow", "title", "description"],
    },
    {
      key: "markets",
      label: "Markets",
      fields: [
        "eyebrow",
        "title",
        "description",
        "backgroundImage",
      ],
    },
    {
      key: "cta",
      label: "Contact CTA",
      fields: sectionFields.cta,
    },
  ],
  markets: [
    {
      key: "hero",
      label: "Hero",
      fields: ["eyebrow", "title", "description"],
    },
    {
      key: "introduction",
      label: "Introduction",
      fields: ["eyebrow", "title", "description"],
    },
    {
      key: "map",
      label: "World Map",
      fields: [
        "eyebrow",
        "title",
        "description",
        "backgroundImage",
      ],
    },
    {
      key: "cta",
      label: "Contact CTA",
      fields: sectionFields.cta,
    },
  ],
};

const fieldNames: Record<string, string> = {
  eyebrow: "Small heading",
  title: "Title",
  description: "Description",
  buttonText: "Button text",
  buttonHref: "Button link",
  backgroundImage: "Background image path",
};

const pageLinks: Record<PageKey, string> = {
  home: "/",
  about: "/about",
  markets: "/markets",
};

function unwrapArray(value: unknown): unknown[] {
  if (Array.isArray(value)) return value;

  if (
    value !== null &&
    typeof value === "object" &&
    "data" in value &&
    Array.isArray(value.data)
  ) {
    return value.data;
  }

  return [];
}

async function apiRequest(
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
      const result = await response.json();

      if (typeof result.message === "string") {
        message = result.message;
      } else if (Array.isArray(result.message)) {
        message = result.message.join(", ");
      }
    } catch {
      // Keep HTTP status if response is not JSON.
    }

    throw new Error(message);
  }

  if (response.status === 204) return null;

  const body = await response.text();

  return body ? JSON.parse(body) : null;
}

function formatDate(value: string | null | undefined) {
  if (!value) return "Not published";

  const date = new Date(value);

  return Number.isNaN(date.getTime())
    ? value
    : date.toLocaleString();
}

function displayField(
  field: string,
  value: string | undefined,
) {
  if (!value?.trim()) return "Not configured";

  if (field === "backgroundImage") {
    return value;
  }

  return value;
}

function SiteEditor({
  role,
}: {
  role: string;
}) {
  const [page, setPage] = useState<PageKey>("home");
  const [locale, setLocale] = useState<Locale>("en");
  const [section, setSection] = useState("hero");

  const [records, setRecords] =
    useState<ContentRecord[]>([]);

  const [editor, setEditor] = useState<Content>({});
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [preview, setPreview] = useState(false);

  const activeSection = sections[page].find(
    (item) => item.key === section,
  ) ?? sections[page][0];

  const record = records.find(
    (item) => item.sectionKey === activeSection.key,
  );

  const baseDraft = record?.draft ?? {};
  const modified =
    JSON.stringify(editor) !== JSON.stringify(baseDraft);

  const canPublish = [
    "ADMIN",
    "SUPER_ADMIN",
  ].includes(role);

  useEffect(() => {
    const controller = new AbortController();

    async function load() {
      try {
        const response = await fetch(
          `${getApiUrl()}/site-content/admin/page/${page}?locale=${locale}`,
          {
            credentials: "include",
            signal: controller.signal,
          },
        );

        if (!response.ok) {
          throw new Error(
            `Could not load CMS (${response.status})`,
          );
        }

        const data: unknown = await response.json();
        const loaded = unwrapArray(data) as ContentRecord[];

        if (!controller.signal.aborted) {
          setRecords(loaded);
          setEditor(
            loaded.find(
              (item) => item.sectionKey === section,
            )?.draft ?? {},
          );
          setError("");
        }
      } catch (cause) {
        if (!controller.signal.aborted) {
          setError(
            cause instanceof Error
              ? cause.message
              : "Unable to load site content.",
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
  }, [page, locale, section]);

  function chooseSection(next: string) {
    if (
      modified &&
      !window.confirm("Discard unsaved changes?")
    ) {
      return;
    }

    setSection(next);
    setEditor(
      records.find((item) => item.sectionKey === next)
        ?.draft ?? {},
    );
    setNotice("");
    setError("");
    setPreview(false);
    setLoading(true);
  }

  function choosePage(next: PageKey) {
    if (
      modified &&
      !window.confirm("Discard unsaved changes?")
    ) {
      return;
    }

    setPage(next);
    setSection("hero");
    setRecords([]);
    setEditor({});
    setNotice("");
    setError("");
    setPreview(false);
    setLoading(true);
  }

  function chooseLocale(next: Locale) {
    if (
      modified &&
      !window.confirm("Discard unsaved changes?")
    ) {
      return;
    }

    setLocale(next);
    setRecords([]);
    setEditor({});
    setNotice("");
    setError("");
    setPreview(false);
    setLoading(true);
  }

  function updateField(field: string, value: string) {
    setEditor((current) => ({
      ...current,
      [field]: value,
    }));
    setNotice("");
  }

  async function saveDraft() {
    if (busy || loading) return;

    setBusy(true);
    setError("");
    setNotice("");

    try {
      const saved = (await apiRequest(
        `/site-content/admin/${page}/${activeSection.key}/${locale}`,
        {
          method: "PUT",
          body: JSON.stringify({
            content: editor,
          }),
        },
      )) as ContentRecord;

      setRecords((current) => [
        ...current.filter(
          (item) => item.sectionKey !== activeSection.key,
        ),
        saved,
      ]);

      setEditor(saved.draft);
      setNotice(
        "Draft saved. Public content has not changed.",
      );
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : "Unable to save draft.",
      );
    } finally {
      setBusy(false);
    }
  }

  async function changePublication(
    action: "publish" | "unpublish",
  ) {
    if (busy || loading || !canPublish) return;

    if (modified) {
      setError("Save your draft before publishing.");
      return;
    }

    if (!record) {
      setError("Create a draft first.");
      return;
    }

    if (
      action === "unpublish" &&
      !window.confirm(
        "Remove this section's CMS content from the public API?",
      )
    ) {
      return;
    }

    setBusy(true);
    setError("");
    setNotice("");

    try {
      const updated = (await apiRequest(
        `/site-content/admin/${page}/${activeSection.key}/${locale}/${action}`,
        { method: "POST" },
      )) as ContentRecord;

      setRecords((current) => [
        ...current.filter(
          (item) => item.sectionKey !== activeSection.key,
        ),
        updated,
      ]);

      setEditor(updated.draft);

      setNotice(
        action === "publish"
          ? "Published successfully."
          : "Content unpublished successfully.",
      );
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : "Unable to update publication.",
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className={styles.cms}>
      <div className={styles.cmsToolbar}>
        <div>
          <p className={styles.eyebrow}>
            CONTENT MANAGEMENT
          </p>
          <h1>Site Editor</h1>
          <p className={styles.cmsSubtitle}>
            Edit the website&apos;s text, buttons and image paths
            without changing source code.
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
            onChange={(event) =>
              choosePage(event.target.value as PageKey)
            }
          >
            <option value="home">Home</option>
            <option value="about">About</option>
            <option value="markets">Markets</option>
          </select>
        </label>

        <label>
          Language
          <select
            value={locale}
            onChange={(event) =>
              chooseLocale(event.target.value as Locale)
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

          {sections[page].map((item) => {
            const existing = records.find(
              (value) => value.sectionKey === item.key,
            );

            return (
              <button
                key={item.key}
                type="button"
                className={
                  section === item.key
                    ? styles.sectionActive
                    : ""
                }
                onClick={() => chooseSection(item.key)}
              >
                <span>{item.label}</span>
                <small>
                  {existing?.published
                    ? "Published"
                    : existing
                      ? "Draft only"
                      : "Not configured"}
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
                {activeSection.key.toUpperCase()} /{" "}
                {locale.toUpperCase()}
              </p>

              <h2>{activeSection.label}</h2>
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
            <p className={styles.success} role="status">
              {notice}
            </p>
          )}

          {loading ? (
            <p>Loading section...</p>
          ) : (
            <>
              <div className={styles.fieldGrid}>
                {activeSection.fields.map((field) => (
                  <label
                    key={field}
                    className={styles.editorField}
                  >
                    <span>
                      {fieldNames[field] ?? field}
                    </span>

                    {field === "description" ? (
                      <textarea
                        rows={5}
                        value={editor[field] ?? ""}
                        onChange={(event) =>
                          updateField(field, event.target.value)
                        }
                        placeholder="Enter description..."
                      />
                    ) : (
                      <input
                        type="text"
                        value={editor[field] ?? ""}
                        onChange={(event) =>
                          updateField(field, event.target.value)
                        }
                        placeholder={
                          field === "backgroundImage"
                            ? "/uploads/your-image.webp"
                            : field === "buttonHref"
                              ? "/contact"
                              : "Enter content..."
                        }
                      />
                    )}

                    {field === "backgroundImage" && (
                      <small>
                        Use a local image path beginning
                        with /uploads/ or /images/.
                        A media picker will be added next.
                      </small>
                    )}
                  </label>
                ))}
              </div>

              <div className={styles.editorActions}>
                <button
                  type="button"
                  className={styles.secondaryButton}
                  onClick={() => setPreview((value) => !value)}
                >
                  {preview
                    ? "Hide preview"
                    : "Preview draft"}
                </button>

                <button
                  type="button"
                  className={styles.secondaryButton}
                  onClick={() => {
                    setEditor(record?.draft ?? {});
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
                  {busy ? "Saving..." : "Save Draft"}
                </button>

                {canPublish && (
                  <button
                    type="button"
                    className={styles.publishButton}
                    onClick={() =>
                      void changePublication("publish")
                    }
                    disabled={busy || modified || !record}
                  >
                    Publish
                  </button>
                )}
              </div>

              {modified && (
                <p className={styles.unsaved}>
                  Unsaved changes. Save your draft
                  before publishing.
                </p>
              )}

              {preview && (
                <div className={styles.preview}>
                  <div className={styles.previewHeader}>
                    <strong>Draft preview</strong>
                    <small>
                      Content only — not the live website.
                    </small>
                  </div>

                  <div className={styles.previewBody}>
                    {activeSection.fields.map((field) => (
                      <div key={field}>
                        <small>
                          {fieldNames[field] ?? field}
                        </small>
                        <p>
                          {displayField(
                            field,
                            editor[field],
                          )}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className={styles.publicationInfo}>
                <div>
                  <h3>Published version</h3>
                  <p>
                    {record?.published
                      ? `Last published: ${formatDate(
                          record.publishedAt,
                        )}`
                      : "This section has no published CMS content."}
                  </p>
                </div>

                {record?.published && canPublish && (
                  <button
                    type="button"
                    className={styles.dangerButton}
                    onClick={() =>
                      void changePublication("unpublish")
                    }
                    disabled={busy || modified}
                  >
                    Unpublish
                  </button>
                )}
              </div>

              {record?.published && (
                <div className={styles.publishedContent}>
                  {Object.entries(record.published).map(
                    ([field, value]) => (
                      <div key={field}>
                        <small>
                          {fieldNames[field] ?? field}
                        </small>
                        <p>{value}</p>
                      </div>
                    ),
                  )}
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}

export default function AdminPage() {
  const [user, setUser] = useState<AdminUser | null>(
    null,
  );
  const [checking, setChecking] = useState(true);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [tab, setTab] = useState<Tab>("site");
  const [items, setItems] = useState<unknown[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();

    async function checkSession() {
      try {
        const response = await fetch(
          `${getApiUrl()}/auth/me`,
          {
            credentials: "include",
            signal: controller.signal,
          },
        );

        if (response.ok) {
          const current =
            (await response.json()) as AdminUser;

          if (!controller.signal.aborted) {
            setUser(current);
          }
        }
      } catch {
        // No active session or backend unavailable.
      } finally {
        if (!controller.signal.aborted) {
          setChecking(false);
        }
      }
    }

    void checkSession();

    return () => controller.abort();
  }, []);

  useEffect(() => {
    if (!user || tab === "site") return;

    const endpoint = endpoints[tab];

    const controller = new AbortController();

    async function loadRecords() {
      try {
        const response = await fetch(
          `${getApiUrl()}${endpoint}`,
          {
            credentials: "include",
            signal: controller.signal,
          },
        );

        if (!response.ok) {
          throw new Error(
            `Unable to load ${tab} (${response.status})`,
          );
        }

        const data: unknown = await response.json();

        if (!controller.signal.aborted) {
          setItems(unwrapArray(data));
          setError("");
        }
      } catch (cause) {
        if (!controller.signal.aborted) {
          setError(
            cause instanceof Error
              ? cause.message
              : "Unable to load records.",
          );
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    void loadRecords();

    return () => controller.abort();
  }, [user, tab]);

  async function login(
    event: FormEvent<HTMLFormElement>,
  ) {
    event.preventDefault();
    if (busy) return;

    setBusy(true);
    setError("");

    try {
      await apiRequest("/auth/login", {
        method: "POST",
        body: JSON.stringify({ email, password }),
      });

      const current =
        (await apiRequest("/auth/me")) as AdminUser;

      setUser(current);
      setPassword("");
      setTab("site");
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : "Login failed.",
      );
    } finally {
      setBusy(false);
    }
  }

  async function logout() {
    if (busy) return;

    setBusy(true);
    setError("");

    try {
      await apiRequest("/auth/logout", {
        method: "POST",
      });

      setUser(null);
      setItems([]);
      setPassword("");
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : "Unable to log out.",
      );
    } finally {
      setBusy(false);
    }
  }

  async function updateLead(
    id: string,
    status: string,
  ) {
    if (busy) return;

    setBusy(true);
    setError("");

    try {
      await apiRequest(
        `/leads/admin/${encodeURIComponent(id)}/status`,
        {
          method: "PATCH",
          body: JSON.stringify({ status }),
        },
      );

      setItems((current) =>
        current.map((item) => {
          const lead = item as Lead;

          return lead.id === id
            ? { ...lead, status }
            : item;
        }),
      );
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : "Unable to update lead.",
      );
    } finally {
      setBusy(false);
    }
  }

  if (checking) {
    return (
      <main className={styles.center}>
        Checking admin session...
      </main>
    );
  }

  if (!user) {
    return (
      <main className={styles.loginPage}>
        <form
          className={styles.loginForm}
          onSubmit={login}
        >
          <p className={styles.eyebrow}>
            MILA GLOBAL
          </p>

          <h1>Admin Login</h1>

          <label>
            Email
            <input
              type="email"
              required
              autoComplete="username"
              value={email}
              onChange={(event) =>
                setEmail(event.target.value)
              }
            />
          </label>

          <label>
            Password
            <input
              type="password"
              required
              autoComplete="current-password"
              value={password}
              onChange={(event) =>
                setPassword(event.target.value)
              }
            />
          </label>

          {error && (
            <p role="alert" className={styles.error}>
              {error}
            </p>
          )}

          <button type="submit" disabled={busy}>
            {busy ? "Signing in..." : "Sign in →"}
          </button>
        </form>
      </main>
    );
  }

  const tabs: { key: Tab; label: string }[] = [
    { key: "site", label: "Site Editor" },
    { key: "leads", label: "Leads" },
    { key: "products", label: "Products" },
    { key: "news", label: "News" },
    { key: "media", label: "Media" },
  ];

  return (
    <div className={styles.dashboard}>
      <header className={styles.topbar}>
        <div>
          <strong>MILA GLOBAL</strong>
          <span>Administration</span>
        </div>

        <div className={styles.account}>
          <span>{user.email}</span>
          <button
            type="button"
            onClick={() => void logout()}
            disabled={busy}
          >
            Log out
          </button>
        </div>
      </header>

      <div className={styles.layout}>
        <aside className={styles.sidebar}>
          {tabs.map((item) => (
            <button
              type="button"
              key={item.key}
              className={
                tab === item.key ? styles.active : ""
              }
              onClick={() => {
                if (tab !== item.key) {
                  setTab(item.key);
                  setItems([]);
                  setError("");
                  setLoading(true);
                }
              }}
            >
              {item.label}
            </button>
          ))}
        </aside>

        <main className={styles.main}>
          {tab === "site" ? (
            <SiteEditor role={user.role} />
          ) : (
            <>
              <p className={styles.eyebrow}>
                ADMIN DASHBOARD
              </p>

              <h1>
                {tabs.find((item) => item.key === tab)
                  ?.label}
              </h1>

              {error && (
                <p role="alert" className={styles.error}>
                  {error}
                </p>
              )}

              {loading ? (
                <p>Loading records...</p>
              ) : tab === "leads" ? (
                <div className={styles.records}>
                  {(items as Lead[]).map((lead) => (
                    <article
                      className={styles.lead}
                      key={lead.id}
                    >
                      <div>
                        <h2>{lead.name}</h2>
                        <p>{lead.email}</p>

                        {lead.company && (
                          <p>{lead.company}</p>
                        )}

                        <p className={styles.message}>
                          {lead.message}
                        </p>

                        <small>
                          Source: {lead.source || "—"}
                        </small>

                        {lead.productId && (
                          <small>
                            Product ID: {lead.productId}
                          </small>
                        )}
                      </div>

                      <select
                        aria-label={`Status for ${lead.name}`}
                        value={lead.status}
                        disabled={busy}
                        onChange={(event) =>
                          void updateLead(
                            lead.id,
                            event.target.value,
                          )
                        }
                      >
                        {leadStatuses.map((status) => (
                          <option
                            key={status}
                            value={status}
                          >
                            {status}
                          </option>
                        ))}
                      </select>
                    </article>
                  ))}

                  {items.length === 0 && (
                    <p>No leads found.</p>
                  )}
                </div>
              ) : (
                <div className={styles.records}>
                  {items.map((item, index) => {
                    const record = item as Record<
                      string,
                      unknown
                    >;

                    return (
                      <article
                        className={styles.record}
                        key={String(record.id ?? index)}
                      >
                        <strong>
                          {String(
                            record.name ??
                              record.filename ??
                              record.id ??
                              `Record ${index + 1}`,
                          )}
                        </strong>

                        <pre>
                          {JSON.stringify(
                            record,
                            null,
                            2,
                          )}
                        </pre>
                      </article>
                    );
                  })}

                  {items.length === 0 && (
                    <p>No records found.</p>
                  )}
                </div>
              )}
            </>
          )}
        </main>
      </div>
    </div>
  );
}

