
"use client";

import {
  useEffect,
  useState,
  type FormEvent,
} from "react";
import { getApiUrl } from "../../lib/products";
import SiteEditor from "./site-editor";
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

type DataTab =
  | "leads"
  | "products"
  | "news"
  | "media";

type Tab = "site" | DataTab;

const endpoints: Record<DataTab, string> = {
  leads: "/leads/admin/all",
  products: "/products/admin/all",
  news: "/news/admin/all",
  media: "/media/admin/all",
};

const tabs: {
  key: Tab;
  label: string;
}[] = [
  { key: "site", label: "Site Editor" },
  { key: "leads", label: "Leads" },
  { key: "products", label: "Products" },
  { key: "news", label: "News" },
  { key: "media", label: "Media" },
];

const leadStatuses = [
  "NEW",
  "CONTACTED",
  "QUALIFIED",
  "CLOSED",
  "SPAM",
];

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
  const response = await fetch(
    `${getApiUrl()}${path}`,
    {
      ...options,
      credentials: "include",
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
      const payload: unknown =
        await response.json();

      if (
        payload &&
        typeof payload === "object" &&
        "message" in payload &&
        typeof payload.message === "string"
      ) {
        message = payload.message;
      }
    } catch {
      // Preserve the HTTP status message.
    }

    throw new Error(message);
  }

  const body = await response.text();
  return body ? JSON.parse(body) : null;
}

export default function AdminPage() {
  const [user, setUser] =
    useState<AdminUser | null>(null);

  const [checking, setChecking] =
    useState(true);

  const [email, setEmail] = useState("");
  const [password, setPassword] =
    useState("");

  const [tab, setTab] = useState<Tab>("site");
  const [items, setItems] =
    useState<unknown[]>([]);

  const [loading, setLoading] =
    useState(true);

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const endpoint =
    tab === "site"
      ? null
      : endpoints[tab];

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
        // No active session.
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
    if (!user || !endpoint) return;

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
            `Unable to load records (${response.status})`,
          );
        }

        const data: unknown =
          await response.json();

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
  }, [user, endpoint]);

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
        body: JSON.stringify({
          email,
          password,
        }),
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
              autoComplete="username"
              required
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
              autoComplete="current-password"
              required
              value={password}
              onChange={(event) =>
                setPassword(event.target.value)
              }
            />
          </label>

          {error && (
            <p
              className={styles.error}
              role="alert"
            >
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={busy}
          >
            {busy
              ? "Signing in..."
              : "Sign in →"}
          </button>
        </form>
      </main>
    );
  }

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
              key={item.key}
              type="button"
              className={
                tab === item.key
                  ? styles.active
                  : ""
              }
              onClick={() => {
                if (tab === item.key) return;

                setTab(item.key);
                setItems([]);
                setError("");
                setLoading(true);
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
                {tabs.find(
                  (item) =>
                    item.key === tab,
                )?.label}
              </h1>

              {error && (
                <p
                  role="alert"
                  className={styles.error}
                >
                  {error}
                </p>
              )}

              {loading ? (
                <p>Loading records...</p>
              ) : tab === "leads" ? (
                <div className={styles.records}>
                  {(items as Lead[]).map(
                    (lead) => (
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

                          <p
                            className={
                              styles.message
                            }
                          >
                            {lead.message}
                          </p>

                          <small>
                            Source:{" "}
                            {lead.source || "—"}
                          </small>

                          {lead.productId && (
                            <small>
                              Product ID:{" "}
                              {lead.productId}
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
                          {leadStatuses.map(
                            (status) => (
                              <option
                                key={status}
                                value={status}
                              >
                                {status}
                              </option>
                            ),
                          )}
                        </select>
                      </article>
                    ),
                  )}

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
                        key={String(
                          record.id ?? index,
                        )}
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
