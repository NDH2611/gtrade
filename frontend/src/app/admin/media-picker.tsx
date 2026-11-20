
"use client";

import Image from "next/image";
import {
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
} from "react";

import { getApiUrl } from "../../lib/products";
import styles from "./media-picker.module.css";

type MediaItem = {
  id: string;
  url: string;
  filename: string;
  alt?: string | null;
  mimeType?: string;
};

type Props = {
  value: string;
  onChange: (path: string) => void;
  disabled?: boolean;
};

const MAX_SIZE = 5 * 1024 * 1024;

function mediaUrl(path: string): string {
  if (!path.startsWith("/uploads/")) {
    return path;
  }

  return new URL(path, getApiUrl()).toString();
}

function isAllowedPath(path: string): boolean {
  return /^\/(?:uploads|images)\/[a-zA-Z0-9/_-]+\.(?:png|jpg|jpeg|webp)$/i.test(
    path,
  );
}

function parseItems(value: unknown): MediaItem[] {
  const source =
    value &&
    typeof value === "object" &&
    !Array.isArray(value) &&
    "data" in value
      ? value.data
      : value;

  if (!Array.isArray(source)) return [];

  return source.filter(
    (item): item is MediaItem =>
      item !== null &&
      typeof item === "object" &&
      typeof item.id === "string" &&
      typeof item.url === "string" &&
      typeof item.filename === "string" &&
      isAllowedPath(item.url),
  );
}

export default function MediaPicker({
  value,
  onChange,
  disabled = false,
}: Props) {
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<MediaItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");

  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;

    const controller = new AbortController();

    async function load() {
      setLoading(true);
      setError("");

      try {
        const response = await fetch(
          `${getApiUrl()}/media/admin/all`,
          {
            credentials: "include",
            signal: controller.signal,
            headers: {
              Accept: "application/json",
            },
          },
        );

        if (!response.ok) {
          throw new Error(
            `Unable to load Media Library (${response.status})`,
          );
        }

        const data: unknown = await response.json();

        if (!controller.signal.aborted) {
          setItems(parseItems(data));
        }
      } catch (cause) {
        if (!controller.signal.aborted) {
          setError(
            cause instanceof Error
              ? cause.message
              : "Unable to load images.",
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
  }, [open]);

  async function upload(
    event: ChangeEvent<HTMLInputElement>,
  ) {
    const file = event.target.files?.[0];
    event.target.value = "";

    if (!file || uploading) return;

    if (
      ![
        "image/jpeg",
        "image/png",
        "image/webp",
      ].includes(file.type)
    ) {
      setError("Use JPG, PNG or WebP images.");
      return;
    }

    if (file.size > MAX_SIZE) {
      setError("Maximum image size is 5 MB.");
      return;
    }

    setUploading(true);
    setError("");

    try {
      const body = new FormData();
      body.append("file", file);

      const response = await fetch(
        `${getApiUrl()}/media/upload`,
        {
          method: "POST",
          credentials: "include",
          body,
        },
      );

      if (!response.ok) {
        throw new Error(
          `Image upload failed (${response.status})`,
        );
      }

      const result: unknown = await response.json();

      if (
        !result ||
        typeof result !== "object" ||
        !("url" in result) ||
        typeof result.url !== "string" ||
        !isAllowedPath(result.url)
      ) {
        throw new Error(
          "Upload succeeded but returned an invalid image path.",
        );
      }

      const uploaded = result as MediaItem;

      setItems((current) => [
        uploaded,
        ...current.filter(
          (item) => item.id !== uploaded.id,
        ),
      ]);

      onChange(uploaded.url);
      setOpen(false);
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : "Unable to upload image.",
      );
    } finally {
      setUploading(false);
    }
  }

  const filtered = items.filter((item) =>
    `${item.filename} ${item.alt ?? ""}`
      .toLowerCase()
      .includes(search.trim().toLowerCase()),
  );

  return (
    <div className={styles.root}>
      <div className={styles.current}>
        {value && isAllowedPath(value) ? (
          <div className={styles.thumbnail}>
            <Image
              src={mediaUrl(value)}
              alt="Selected background"
              fill
              unoptimized
              sizes="160px"
              className={styles.image}
            />
          </div>
        ) : (
          <div className={styles.fallback}>
            Figma default
          </div>
        )}

        <div className={styles.currentDetails}>
          <strong>
            {value || "Current design background"}
          </strong>
          <span>
            {value
              ? "Selected CMS image"
              : "No replacement image selected"}
          </span>
        </div>
      </div>

      <div className={styles.actions}>
        <button
          type="button"
          className={styles.primary}
          onClick={() => setOpen(true)}
          disabled={disabled}
        >
          Choose image
        </button>

        {value && (
          <button
            type="button"
            className={styles.secondary}
            onClick={() => onChange("")}
            disabled={disabled}
          >
            Use default
          </button>
        )}
      </div>

      {open && (
        <div
          className={styles.overlay}
          role="presentation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              setOpen(false);
            }
          }}
        >
          <section
            className={styles.dialog}
            role="dialog"
            aria-modal="true"
            aria-label="Choose background image"
          >
            <div className={styles.dialogHeader}>
              <div>
                <h2>Media Library</h2>
                <p>
                  Choose an existing image or upload a new one.
                </p>
              </div>

              <button
                type="button"
                className={styles.close}
                onClick={() => setOpen(false)}
                aria-label="Close Media Library"
              >
                ×
              </button>
            </div>

            <div className={styles.toolbar}>
              <input
                type="search"
                aria-label="Search media"
                placeholder="Search images..."
                value={search}
                onChange={(event) =>
                  setSearch(event.target.value)
                }
              />

              <input
                ref={inputRef}
                type="file"
                accept="image/png,image/jpeg,image/webp"
                className={styles.hidden}
                onChange={(event) =>
                  void upload(event)
                }
              />

              <button
                type="button"
                className={styles.primary}
                disabled={uploading}
                onClick={() =>
                  inputRef.current?.click()
                }
              >
                {uploading
                  ? "Uploading..."
                  : "Upload image"}
              </button>
            </div>

            {error && (
              <p className={styles.error} role="alert">
                {error}
              </p>
            )}

            <div className={styles.library}>
              {loading ? (
                <p role="status">Loading images...</p>
              ) : filtered.length === 0 ? (
                <p>No images found.</p>
              ) : (
                <div className={styles.grid}>
                  {filtered.map((item) => (
                    <button
                      type="button"
                      className={styles.item}
                      key={item.id}
                      disabled={uploading}
                      onClick={() => {
                        onChange(item.url);
                        setOpen(false);
                      }}
                    >
                      <span className={styles.itemImage}>
                        <Image
                          src={mediaUrl(item.url)}
                          alt={
                            item.alt ||
                            item.filename
                          }
                          fill
                          unoptimized
                          sizes="(max-width: 600px) 45vw, 180px"
                          className={styles.image}
                        />
                      </span>

                      <span className={styles.filename}>
                        {item.filename}
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className={styles.dialogFooter}>
              <button
                type="button"
                className={styles.secondary}
                onClick={() => setOpen(false)}
              >
                Cancel
              </button>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
