"use client";


import Link from "next/link";
import type { ReactNode } from "react";
import LanguageSwitch from "./language-switch";
import { useSiteLocale } from "../lib/site-locale";
import styles from "./public-shell.module.css";
import { cmsText, usePublishedSections, type SiteLocale } from "../lib/site-content";

type PageName =
  | "about"
  | "markets"
  | "news"
  | "favorites"
  | "none";

type ShellProps = {
  children: ReactNode;
  active?: PageName;
  locale?: SiteLocale;
};

type BannerContent = {
  eyebrow?: string;
  title?: string;
  description?: string;
  buttonText?: string;
  buttonHref?: string;
};

function Lines({ value }: { value: string }) {
  return (
    <>
      {value.split("\n").map((line, index) => (
        <span key={index}>
          {index > 0 && <br />}
          {line}
        </span>
      ))}
    </>
  );
}

export function Brand() {
  return (
    <Link
      href="/"
      className={styles.brand}
      aria-label="MILA GLOBAL Home"
    >
      <svg
        viewBox="0 0 110 90"
        fill="currentColor"
        className={styles.brandIcon}
        aria-hidden="true"
      >
        <path d="M0 86C28 83 41 66 44 40L46 27L58 18V55C58 72 47 83 29 86Z" />
        <path d="M32 86C55 81 63 65 64 43V14L77 5V61C77 73 81 81 91 86Z" />
        <path d="M66 86C77 81 82 71 82 55V2L96 0V63C96 74 101 82 110 86Z" />
      </svg>

      <span className={styles.brandWords}>
        <strong>MILA</strong>
        <small>GLOBAL</small>
      </span>
    </Link>
  );
}

const navigation = [
  { label: "Home", href: "/", key: "none" },
  { label: "About", href: "/about", key: "about" },
  {
    label: "Products",
    href: "/products",
    key: "products",
  },
  {
    label: "Markets",
    href: "/markets",
    key: "markets",
  },
  {
    label: "Contact",
    href: "/contact",
    key: "contact",
  },
];

export function PublicShell({
  children,
  active = "none",
  locale = "en",
}: ShellProps) {
  const [savedLocale] = useSiteLocale();
  const currentLocale = locale === "en" ? savedLocale : locale;
  const footerCms = usePublishedSections("footer", currentLocale);
  const menuVi: Record<string, string> = {
    Home: "Trang chủ", About: "Giới thiệu", Products: "Sản phẩm",
    Markets: "Thị trường", Contact: "Liên hệ",
  };
  return (
    <div className={styles.page}>
      <LanguageSwitch />
      <header className={styles.header}>
        <div className={styles.container}>
          <div className={styles.headerInner}>
            <Brand />

            <nav
              className={styles.nav}
              aria-label="Main navigation"
            >
              {navigation.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={
                    active === item.key
                      ? "page"
                      : undefined
                  }
                >
                  {currentLocale === "vi" ? menuVi[item.label] ?? item.label : item.label}
                </Link>
              ))}
            </nav>

            <Link
              href="/contact"
              className={styles.headerButton}
            >
              {currentLocale === "vi" ? "Liên hệ ngay" : "Get in touch"}
              <span aria-hidden="true">→</span>
            </Link>
          </div>
        </div>
      </header>

      <main>{children}</main>

      <footer className={styles.footer}>
        <div className={styles.container}>
          <div className={styles.footerMain}>
            <Brand />

            <p>
              {cmsText(footerCms, "main", "description", "MILA Global connects motorcycles and related products with growing international markets, with a focus on reliable trade and long-term business partnerships.")}
            </p>
          </div>

          <div className={styles.footerBottom}>
            <span>
              {cmsText(footerCms, "main", "copyright", "© 2026 MILA Global. All rights reserved.")}
            </span>

            <div className={styles.legal}>
              <Link href="/privacy">
                {cmsText(footerCms, "main", "privacyText", "Privacy Policy")}
              </Link>
              <Link href="/terms">
                {cmsText(footerCms, "main", "termsText", "Terms of Service")}
              </Link>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}

type HeroProps = {
  eyebrow: string;
  title: ReactNode;
  description?: string;
  backHref?: string;
  backLabel?: string;
};

export function PageHero({
  eyebrow,
  title,
  description,
  backHref = "/",
  backLabel = "Back to home",
}: HeroProps) {
  return (
    <section className={styles.hero}>
      <div className={styles.container}>
        <div className={styles.heroContent}>
          <p className={styles.eyebrow}>
            {eyebrow}
          </p>

          <h1>{title}</h1>

          {description && (
            <p className={styles.heroDescription}>
              {description}
            </p>
          )}

          <Link
            href={backHref}
            className={styles.whiteButton}
          >
            {backLabel}
            <span aria-hidden="true">→</span>
          </Link>
        </div>
      </div>
    </section>
  );
}

export function ContactBanner({
  content,
}: {
  content?: BannerContent;
}) {
  const [locale] = useSiteLocale();
  const eyebrow =
    content?.eyebrow ?? (locale === "vi" ? "HỢP TÁC CÙNG CHÚNG TÔI" : "LET'S WORK TOGETHER");

  const title =
    content?.title ?? (locale === "vi" ? "Kết nối kinh doanh\nVươn ra thế giới" : "Move Business\nBeyond Borders");

  const buttonText =
    content?.buttonText ?? (locale === "vi" ? "Liên hệ" : "Contact us");

  const buttonHref =
    content?.buttonHref ?? "/contact";

  return (
    <section className={styles.contactBanner}>
      <div className={styles.container}>
        <div className={styles.contactContent}>
          <p className={styles.lightEyebrow}>
            {eyebrow}
          </p>

          <h2>
            <Lines value={title} />
          </h2>

          <Link
            href={buttonHref}
            className={styles.whiteButton}
          >
            {buttonText}
            <span aria-hidden="true">→</span>
          </Link>
        </div>
      </div>
    </section>
  );
}

export function MarketsBanner({
  content,
}: {
  content?: BannerContent;
}) {
  const eyebrow =
    content?.eyebrow ?? "OUR MARKETS";

  const title =
    content?.title ?? "A Global\nPresence";

  const description =
    content?.description ??
    "Serving growing markets with local insight, reliable trade coordination and a strong focus on Africa.";

  const buttonText =
    content?.buttonText ?? "View our markets";

  const buttonHref =
    content?.buttonHref ?? "/markets";

  return (
    <section className={styles.marketsBanner}>
      <div className={styles.container}>
        <div className={styles.marketsContent}>
          <p className={styles.lightEyebrow}>
            {eyebrow}
          </p>

          <h2>
            <Lines value={title} />
          </h2>

          <p>{description}</p>

          <Link
            href={buttonHref}
            className={styles.outlineButton}
          >
            {buttonText}
            <span aria-hidden="true">→</span>
          </Link>
        </div>
      </div>
    </section>
  );
}
