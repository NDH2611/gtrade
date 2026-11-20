
"use client";

import { useState } from "react";
import { getApiUrl } from "../../lib/products";
import styles from "./admin.module.css";

export type ContentVersion = {
  id: string;
  content: Record<string, string>;
  publishedAt: string;
};

type Props = {
  page: string;
  section: string;
  locale: string;
  history: ContentVersion[];
  busy: boolean;
  unsaved: boolean;
  onRestored: (
    record: Record<string, unknown>,
  ) => void;
  onError: (message: string) => void;
};

export default function SiteHistory({
  page,
  section,
  locale,
  history,
  busy,
  unsaved,
  onRestored,
  onError,
}: Props) {
  const [selected, setSelected] = useState<
    string | null
  >(null);
  const [restoring, setRestoring] = useState(false);

  const version =
    history.find((item) => item.id === selected) ??
    null;

  async function restore() {
    if (!version || restoring || busy) return;

    if (
      !window.confirm(
        "Restore this version to Draft? The public website will not change until you publish.",
      )
    ) {
      return;
    }

    setRestoring(true);
    onError("");

    try {
      const response = await fetch(
        `${getApiUrl()}/site-content/admin/${page}/${section}/${locale}/restore`,
        {
          method: "POST",
          credentials: "include",
          headers: {
            Accept: "application/json",
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            versionId: version.id,
          }),
        },
      );

      if (!response.ok) {
        throw new Error(
          `Restore failed (${response.status})`,
        );
      }

      const record: Record<string, unknown> =
        await response.json();

      onRestored(record);
      setSelected(null);
    } catch (cause) {
      onError(
        cause instanceof Error
          ? cause.message
          : "Unable to restore version.",
      );
    } finally {
      setRestoring(false);
    }
  }

  return (
    <section className={styles.historyPanel}>
      <div className={styles.historyHeading}>
        <div>
          <h3>Version history</h3>
          <p>
            Up to 2 previous published versions
            are kept for this section and language.
          </p>
        </div>
      </div>

      {history.length === 0 ? (
        <p className={styles.historyEmpty}>
          No previous published versions yet.
        </p>
      ) : (
        <div className={styles.historyList}>
          {history.map((item, index) => (
            <button
              type="button"
              key={item.id}
              className={
                selected === item.id
                  ? styles.historySelected
                  : ""
              }
              onClick={() =>
                setSelected(
                  selected === item.id
                    ? null
                    : item.id,
                )
              }
              disabled={busy || restoring}
            >
              <strong>
                Previous version {index + 1}
              </strong>

              <span>
                {new Date(
                  item.publishedAt,
                ).toLocaleString()}
              </span>
            </button>
          ))}
        </div>
      )}

      {version && (
        <div className={styles.historyPreview}>
          <strong>Selected version</strong>

          {Object.entries(version.content).map(
            ([field, value]) => (
              <div key={field}>
                <small>{field}</small>
                <p>{String(value)}</p>
              </div>
            ),
          )}

          {unsaved && (
            <p className={styles.unsaved}>
              You have unsaved edits. Save or
              reset them before restoring.
            </p>
          )}

          <button
            type="button"
            className={styles.primaryButton}
            disabled={
              restoring || busy || unsaved
            }
            onClick={() => void restore()}
          >
            {restoring
              ? "Restoring..."
              : "Restore to Draft"}
          </button>
        </div>
      )}
    </section>
  );
}
