
"use client";

import Image from "next/image";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
} from "react";

import { getApiUrl } from "../../lib/products";
import styles from "./media-manager.module.css";

type MediaItem = {
  id: string;
  url: string;
  filename: string;
  mimeType: string;
  size: number;
  width: number | null;
  height: number | null;
  alt: string | null;
  createdAt?: string;
};

const MAX_FILE_SIZE = 5 * 1024 * 1024;

const ALLOWED_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
]);

function getMediaUrl(path: string) {
  if (!/^\/uploads\/[a-zA-Z0-9_-]+\.(jpg|jpeg|png|webp)$/i.test(path)) {
    return "";
  }

  return new URL(path, getApiUrl()).toString();
}

function formatSize(size: number) {
  if (!Number.isFinite(size) || size < 0) return "Unknown";
  return `${(size / 1024 / 1024).toFixed(2)} MB`;
}

function formatDate(date?: string) {
  if (!date) return "Unknown";

  const parsed = new Date(date);
  return Number.isNaN(parsed.getTime())
    ? "Unknown"
    : parsed.toLocaleString();
}

function parseMedia(data: unknown): MediaItem[] {
  const source =
    data &&
    typeof data === "object" &&
    !Array.isArray(data) &&
    "data" in data
      ? data.data
      : data;

  if (!Array.isArray(source)) return [];

  return source.filter((value): value is MediaItem => {
    if (!value || typeof value !== "object") return false;

    const item = value as Partial<MediaItem>;

    return (
      typeof item.id === "string" &&
      typeof item.url === "string" &&
      Boolean(getMediaUrl(item.url)) &&
      typeof item.filename === "string" &&
      typeof item.size === "number"
    );
  });
}

async function readError(response: Response) {
  try {
    const data: unknown = await response.json();

    if (data && typeof data === "object" && "message" in data) {
      if (typeof data.message === "string") {
        return data.message;
      }

      if (Array.isArray(data.message)) {
        return data.message.join(", ");
      }
    }
  } catch {
    // Use HTTP status as fallback.
  }

  return `Request failed (HTTP ${response.status})`;
}

export default function MediaManager() {
  const [items, setItems] = useState<MediaItem[]>([]);
  const [query, setQuery] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [revision, setRevision] = useState(0);

  const inputRef = useRef<HTMLInputElement>(null);

  const loadMedia = useCallback(async (signal: AbortSignal) => {
    const response = await fetch(
      `${getApiUrl()}/media/admin/all`,
      {
        method: "GET",
        credentials: "include",
        cache: "no-store",
        signal,
      },
    );

    if (!response.ok) {
      throw new Error(await readError(response));
    }

    const data: unknown = await response.json();
    return parseMedia(data);
  }, []);

  useEffect(() => {
    const controller = new AbortController();

    async function load() {
      try {
        const result = await loadMedia(controller.signal);

        if (!controller.signal.aborted) {
          setItems(result);
          setError("");
        }
      } catch (cause) {
        if (!controller.signal.aborted) {
          setError(
            cause instanceof Error
              ? cause.message
              : "Unable to load Media Library.",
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
  }, [loadMedia, revision]);

  async function upload(event: ChangeEvent<HTMLInputElement>) {
    const files = Array.from(event.target.files ?? []);
    event.target.value = "";

    if (files.length === 0 || uploading) return;

    for (const file of files) {
      if (!ALLOWED_TYPES.has(file.type)) {
        setError(`${file.name}: only JPG, PNG and WebP are supported.`);
        return;
      }

      if (file.size === 0 || file.size > MAX_FILE_SIZE) {
        setError(`${file.name}: image must be between 1 byte and 5 MB.`);
        return;
      }
    }

    setUploading(true);
    setError("");
    setNotice("");

    let uploaded = 0;

    try {
      for (const file of files) {
        const data = new FormData();
        data.append("file", file);

        const response = await fetch(
          `${getApiUrl()}/media/upload`,
          {
            method: "POST",
            credentials: "include",
            body: data,
          },
        );

        if (!response.ok) {
          throw new Error(
            `${file.name}: ${await readError(response)}`,
          );
        }

        uploaded += 1;
      }

      setNotice(
        `${uploaded} image${uploaded === 1 ? "" : "s"} uploaded successfully.`,
      );
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : "Upload failed.",
      );

      if (uploaded > 0) {
        setNotice(`${uploaded} image(s) uploaded before the error.`);
      }
    } finally {
      setUploading(false);
      setLoading(true);
      setRevision((value) => value + 1);
    }
  }

  async function copyPath(path: string) {
    try {
      await navigator.clipboard.writeText(path);
      setNotice(`Copied: ${path}`);
      setError("");
    } catch {
      setError("Could not copy automatically. Select the path and copy it.");
    }
  }

  const filtered = items.filter((item) =>
    `${item.filename} ${item.alt ?? ""} ${item.id}`
      .toLocaleLowerCase()
      .includes(query.trim().toLocaleLowerCase()),
  );

  const selected = items.find((item) => item.id === selectedId) ?? null;

  return (
    <div className={styles.root}>
      <div className={styles.heading}>
        <div>
          <p className={styles.eyebrow}>ASSET MANAGEMENT</p>
          <h1>Media Library</h1>
          <p>
            Upload, search and reuse images across MILA GLOBAL.
          </p>
        </div>

        <div className={styles.headingActions}>
          <button
            type="button"
            className={styles.secondary}
            disabled={loading || uploading}
            onClick={() => {
              setLoading(true);
              setRevision((current) => current + 1);
            }}
          >
            Refresh
          </button>

          <button
            type="button"
            className={styles.primary}
            disabled={uploading}
            onClick={() => inputRef.current?.click()}
          >
            {uploading ? "Uploading..." : "+ Upload images"}
          </button>
        </div>
      </div>

      <input
        ref={inputRef}
        className={styles.hiddenInput}
        type="file"
        multiple
        accept="image/jpeg,image/png,image/webp"
        onChange={(event) => void upload(event)}
      />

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

      <div className={styles.toolbar}>
        <input
          type="search"
          value={query}
          placeholder="Search by filename or ID..."
          aria-label="Search media"
          onChange={(event) => setQuery(event.target.value)}
        />

        <span>
          {filtered.length} / {items.length} images
        </span>
      </div>

      {loading ? (
        <div className={styles.empty} role="status">
          Loading Media Library...
        </div>
      ) : filtered.length === 0 ? (
        <div className={styles.empty}>
          {items.length === 0
            ? "No images uploaded yet."
            : "No images match your search."}
        </div>
      ) : (
        <div className={styles.gallery}>
          {filtered.map((item) => (
            <button
              key={item.id}
              type="button"
              className={`${styles.card} ${
                selectedId === item.id ? styles.selected : ""
              }`}
              onClick={() =>
                setSelectedId((current) =>
                  current === item.id ? null : item.id,
                )
              }
              aria-pressed={selectedId === item.id}
            >
              <div className={styles.imageFrame}>
                <Image
                  src={getMediaUrl(item.url)}
                  alt={item.alt || item.filename}
                  fill
                  unoptimized
                  sizes="(max-width: 640px) 45vw, (max-width: 1100px) 30vw, 220px"
                  className={styles.image}
                />
              </div>

              <div className={styles.cardBody}>
                <strong title={item.filename}>{item.filename}</strong>
                <span>{formatSize(item.size)}</span>
              </div>
            </button>
          ))}
        </div>
      )}

      {selected && (
        <section className={styles.details}>
          <div className={styles.detailsHeading}>
            <h2>Image details</h2>
            <button
              type="button"
              className={styles.secondary}
              onClick={() => setSelectedId(null)}
            >
              Close
            </button>
          </div>

          <div className={styles.detailsGrid}>
            <div className={styles.largeImage}>
              <Image
                src={getMediaUrl(selected.url)}
                alt={selected.alt || selected.filename}
                fill
                unoptimized
                sizes="(max-width: 750px) 100vw, 420px"
                className={styles.image}
              />
            </div>

            <div className={styles.metadata}>
              <div>
                <small>Filename</small>
                <strong>{selected.filename}</strong>
              </div>

              <div>
                <small>Dimensions</small>
                <strong>
                  {selected.width && selected.height
                    ? `${selected.width} × ${selected.height}px`
                    : "Unknown"}
                </strong>
              </div>

              <div>
                <small>Size</small>
                <strong>{formatSize(selected.size)}</strong>
              </div>

              <div>
                <small>Uploaded</small>
                <strong>{formatDate(selected.createdAt)}</strong>
              </div>

              <div>
                <small>Path</small>
                <input
                  value={selected.url}
                  readOnly
                  aria-label="Image path"
                  onFocus={(event) => event.target.select()}
                />
              </div>

              <button
                type="button"
                className={styles.primary}
                onClick={() => void copyPath(selected.url)}
              >
                Copy image path
              </button>
            </div>
          </div>

          <p className={styles.help}>
            Delete is disabled until image usage in Products, News,
            CMS drafts, published content and version history can be
            checked safely.
          </p>
        </section>
      )}
    </div>
  );
}
