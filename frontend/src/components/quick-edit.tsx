"use client";

import { Suspense, useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { getApiUrl } from "../lib/products";
import MediaPicker from "../app/admin/media-picker";
import { EDITOR_PAGES, getEditorDefaults } from "../lib/site-editor-defaults";
import styles from "./quick-edit.module.css";

type Locale = "en" | "vi";
type PageKey = "home" | "about" | "markets" | "contact" | "products" | "news";
type EditPage = PageKey | "footer";
type Account = { role?: string };
type Content = Record<string, string>;
type CMSRecord = {
  sectionKey?: string;
  draft?: unknown;
  published?: unknown;
  draftContent?: unknown;
  publishedContent?: unknown;
  content?: unknown;
};

const sections: Record<EditPage, Record<string, string[]>> = {
  home: {
    hero: ["eyebrow", "title", "description", "buttonText", "buttonHref", "backgroundImage"],
    sourcing: ["title", "description"],
    supplyChain: ["title", "description"],
    distribution: ["title", "description"],
    tradeAdvisory: ["title", "description"],
    about: ["eyebrow", "title", "description", "buttonText", "buttonHref"],
    products: ["eyebrow", "title", "description"],
    markets: ["eyebrow", "title", "description", "buttonText", "buttonHref", "backgroundImage"],
    cta: ["eyebrow", "title", "buttonText", "buttonHref", "backgroundImage"],
  },
  about: {
    hero: ["eyebrow", "title", "description"],
    introduction: ["eyebrow", "title", "description"],
    capabilities: ["eyebrow", "title", "description"],
    markets: ["eyebrow", "title", "description", "backgroundImage"],
    cta: ["eyebrow", "title", "buttonText", "buttonHref", "backgroundImage"],
  },
  markets: {
    hero: ["eyebrow", "title", "description"],
    introduction: ["eyebrow", "title", "description"],
    map: ["eyebrow", "title", "description", "backgroundImage"],
    cta: ["eyebrow", "title", "buttonText", "buttonHref", "backgroundImage"],
  },
  contact: {
    hero: ["eyebrow", "title", "description"],
    introduction: ["eyebrow", "title", "description"],
    form: ["title", "description"],
  },
  products: { hero: ["eyebrow", "title", "description"] },
  news: { hero: ["eyebrow", "title", "description"] },
  footer: { main: ["description", "copyright", "privacyText", "termsText"] },
};

function toContent(input: unknown): Content | null {
  if (!input || typeof input !== "object" || Array.isArray(input)) return null;
  const obj = input as Record<string, unknown>;
  const result: Content = {};
  for (const [key, value] of Object.entries(obj)) {
    if (typeof value === "string") result[key] = value;
  }
  return result;
}

function sectionRecord(input: unknown, key: string): CMSRecord | null {
  if (Array.isArray(input)) {
    return (input.find((v) => v && typeof v === "object" &&
      (v as CMSRecord).sectionKey === key) as CMSRecord | undefined) ?? null;
  }
  if (!input || typeof input !== "object") return null;
  const obj = input as Record<string, unknown>;
  if (Array.isArray(obj.data)) return sectionRecord(obj.data, key);
  if (Array.isArray(obj.sections)) return sectionRecord(obj.sections, key);
  const direct = obj[key];
  if (direct && typeof direct === "object") return direct as CMSRecord;
  if (obj.sections && typeof obj.sections === "object") {
    return sectionRecord(obj.sections, key);
  }
  return null;
}

function getExisting(input: CMSRecord | null): Content | null {
  if (!input) return null;
  const candidates = [input.draftContent, input.draft, input.content,
    input.publishedContent, input.published];
  for (const candidate of candidates) {
    const direct = toContent(candidate);
    if (direct && Object.keys(direct).length) return direct;
    if (candidate && typeof candidate === "object" && "content" in candidate) {
      const nested = toContent((candidate as { content?: unknown }).content);
      if (nested && Object.keys(nested).length) return nested;
    }
  }
  return null;
}

async function api(path: string, method = "GET", content?: Content, signal?: AbortSignal): Promise<unknown> {
  const response = await fetch(`${getApiUrl()}${path}`, {
    method,
    credentials: "include",
    cache: "no-store",
    signal,
    headers: { Accept: "application/json", ...(content ? { "Content-Type": "application/json" } : {}) },
    ...(content ? { body: JSON.stringify({ content }) } : {}),
  });
  if (!response.ok) {
    let message = `HTTP ${response.status}`;
    try {
      const body = await response.json() as { message?: string | string[] };
      if (typeof body.message === "string") message = body.message;
      else if (Array.isArray(body.message)) message = body.message.join(", ");
    } catch { /* fallback to status */ }
    throw new Error(message);
  }
  return response.status === 204 ? null : response.json();
}

function QuickEditContent() {
  const pathname = usePathname();
  const page: PageKey | null = pathname === "/" ? "home" :
    pathname === "/about" ? "about" : pathname === "/markets" ? "markets" :
    pathname === "/contact" ? "contact" : pathname === "/products" ? "products" :
    pathname === "/news" ? "news" : null;
  const [role, setRole] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const [locale, setLocale] = useState<Locale>("en");
  const [editPage, setEditPage] = useState<EditPage | null>(null);
  const [section, setSection] = useState("");
  const [values, setValues] = useState<Content>({});
  const [loaded, setLoaded] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    if (!page) return;
    const controller = new AbortController();
    fetch(`${getApiUrl()}/auth/me`, { credentials: "include", signal: controller.signal })
      .then((r) => r.ok ? r.json() as Promise<Account> : null)
      .then((account) => {
        if (!controller.signal.aborted && account &&
          ["EDITOR", "ADMIN", "SUPER_ADMIN"].includes(account.role ?? "")) {
          setRole(account.role ?? null);
        }
      }).catch(() => undefined);
    return () => controller.abort();
  }, [page]);

  useEffect(() => {
    if (!open || !page || !section) return;
    const activePage = editPage ?? page;
    const activeSection = section;
    const controller = new AbortController();

    async function loadSection() {
      try {
        const data = await api(
          `/site-content/admin/page/${activePage}?locale=${locale}`,
          "GET",
          undefined,
          controller.signal,
        );
        if (controller.signal.aborted) return;
        const record = sectionRecord(data, activeSection);
        const current = getExisting(record);
        const allowed = sections[activePage][activeSection];
        const defaultSection = EDITOR_PAGES[activePage].find(
          (item) => item.key === activeSection,
        );
        const fallback = defaultSection
          ? getEditorDefaults(defaultSection, locale)
          : {};
        setValues(Object.fromEntries(
          Object.entries({ ...fallback, ...current }).filter(
            ([key]) => allowed.includes(key),
          ),
        ));
        setLoaded(true);
      } catch (cause) {
        if (!controller.signal.aborted) {
          setError(cause instanceof Error ? cause.message : "Could not load section.");
        }
      } finally {
        if (!controller.signal.aborted) setBusy(false);
      }
    }

    void loadSection();
    return () => controller.abort();
  }, [open, page, editPage, section, locale]);

  function selectSection(next: string) {
    setSection(next);
    setLoaded(false);
    setBusy(Boolean(next));
    setError("");
    setMessage("");
  }

  function selectLocale(next: Locale) {
    setLocale(next);
    setLoaded(false);
    setBusy(Boolean(section));
    setError("");
    setMessage("");
  }

  function close() {
    setOpen(false);
    setSection("");
    setEditPage(null);
    setLoaded(false);
    setBusy(false);
    setError("");
    setMessage("");
  }

  if (!page || !role) return null;
  const activePage = editPage ?? page;
  const allowed = section ? sections[activePage][section] ?? [] : [];
  const canPublish = role === "ADMIN" || role === "SUPER_ADMIN";

  async function save(publish: boolean) {
    if (!page || !section || busy || !loaded) return;
    const target = editPage ?? page;
    setBusy(true);
    setError("");
    setMessage("");
    try {
      await api(`/site-content/admin/${target}/${section}/${locale}`, "PUT", values);
      if (publish) {
        await api(`/site-content/admin/${target}/${section}/${locale}/publish`, "POST");
        setMessage("Đã Publish. Tải lại trang để xem nội dung mới.");
      } else {
        setMessage("Đã lưu Draft. Nội dung công khai chưa thay đổi.");
      }
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Save failed.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <button className={styles.launcher} type="button" onClick={() => setOpen(true)}>
        ✎ Edit this page
      </button>
      {open && (
        <div className={styles.backdrop} role="presentation" onMouseDown={(event) => {
          if (event.target === event.currentTarget) close();
        }}>
          <section className={styles.panel} role="dialog" aria-modal="true" aria-label="Quick edit CMS">
            <div className={styles.heading}>
              <div><strong>Quick Edit · {activePage}</strong><small>Chỉ hiển thị với Admin / Editor</small></div>
              <button type="button" className={styles.close} onClick={close} aria-label="Close editor">×</button>
            </div>
            <div className={styles.selectors}>
              <label>Page
                <select value={activePage} disabled={busy} onChange={(e) => {
                  setEditPage(e.target.value as EditPage);
                  setSection(""); setLoaded(false); setError(""); setMessage("");
                }}>
                  <option value={page}>Current page</option>
                  <option value="footer">Global footer</option>
                </select>
              </label>
              <label>Section
                <select value={section} onChange={(e) => selectSection(e.target.value)} disabled={busy}>
                  <option value="">Chọn section</option>
                  {Object.keys(sections[activePage]).map((key) => <option value={key} key={key}>{key}</option>)}
                </select>
              </label>
              <label>Language
                <select value={locale} onChange={(e) => selectLocale(e.target.value as Locale)} disabled={busy}>
                  <option value="en">English</option><option value="vi">Tiếng Việt</option>
                </select>
              </label>
            </div>
            {busy && <p role="status">Đang xử lý...</p>}
            {error && <p className={styles.error} role="alert">{error}</p>}
            {message && <p className={styles.success} role="status">{message}</p>}
            {loaded && !busy && (
              <div className={styles.fields}>
                {allowed.map((key) => <div key={key} className={styles.field}>
                  <label htmlFor={`quick-edit-${key}`}>{key}</label>
                  {key === "backgroundImage" ? (
                    <MediaPicker value={values[key] ?? ""} onChange={(value) =>
                      setValues((old) => ({ ...old, [key]: value }))} disabled={busy} />
                  ) : key === "description" ? (
                    <textarea id={`quick-edit-${key}`} rows={4} value={values[key] ?? ""}
                      onChange={(e) => setValues((old) => ({ ...old, [key]: e.target.value }))} />
                  ) : (
                    <input id={`quick-edit-${key}`} value={values[key] ?? ""}
                      onChange={(e) => setValues((old) => ({ ...old, [key]: e.target.value }))} />
                  )}
                </div>)}
              </div>
            )}
            <div className={styles.actions}>
              <button type="button" disabled={!loaded || busy} onClick={() => void save(false)}>Save Draft</button>
              {canPublish && <button type="button" disabled={!loaded || busy} className={styles.publish}
                onClick={() => void save(true)}>Save & Publish</button>}
              <a href="/admin">Open full Site Editor</a>
            </div>
          </section>
        </div>
      )}
    </>
  );
}

export default function QuickEdit() {
  return (
    <Suspense fallback={null}>
      <QuickEditContent />
    </Suspense>
  );
}
