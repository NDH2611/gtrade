"use client";

import { useSiteLocale } from "../lib/site-locale";
import styles from "./language-switch.module.css";

export default function LanguageSwitch() {
  const [locale, setLocale] = useSiteLocale();
  return (
    <div className={styles.switch} role="group" aria-label="Website language">
      <button type="button" aria-pressed={locale === "en"}
        onClick={() => setLocale("en")}>EN</button>
      <button type="button" aria-pressed={locale === "vi"}
        onClick={() => setLocale("vi")}>VI</button>
    </div>
  );
}
