
"use client";

import Link from "next/link";

import {
  ContactBanner,
  MarketsBanner,
  PageHero,
  PublicShell,
} from "../../components/public-shell";

import {
  cmsHref,
  cmsText,
  usePublishedSections,
} from "../../lib/site-content";

import styles from "./page.module.css";
import { useSiteLocale } from "../../lib/site-locale";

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

export default function MarketsPage() {
  const [locale] = useSiteLocale();
  const sections = usePublishedSections("markets", locale);

  function field(
    section: string,
    name: string,
    fallback: string,
  ) {
    return cmsText(
      sections,
      section,
      name,
      fallback,
    );
  }

  const mapContent = {
    eyebrow: field(
      "map",
      "eyebrow",
      "OUR MARKETS",
    ),
    title: field(
      "map",
      "title",
      "A Global\nPresence",
    ),
    description: field(
      "map",
      "description",
      "Serving growing markets with local insight, reliable trade coordination and a strong focus on Africa.",
    ),
    buttonText: "View our markets",
    buttonHref: "/markets",
  };

  const ctaContent = {
    eyebrow: field(
      "cta",
      "eyebrow",
      "LET'S WORK TOGETHER",
    ),
    title: field(
      "cta",
      "title",
      "Move Business\nBeyond Borders",
    ),
    buttonText: field(
      "cta",
      "buttonText",
      "Contact us",
    ),
    buttonHref: cmsHref(
      field(
        "cta",
        "buttonHref",
        "/contact",
      ),
      "/contact",
    ),
  };

  return (
    <PublicShell active="markets" locale={locale}>
      <PageHero
        eyebrow={field(
          "hero",
          "eyebrow",
          "OUR MARKETS",
        )}
        title={
          <Lines
            value={field(
              "hero",
              "title",
              "A Global\nPresence",
            )}
          />
        }
        description={field(
          "hero",
          "description",
          "Serving growing markets with local insight, reliable trade coordination and a strong focus on Africa.",
        )}
      />

      <section className={styles.intro}>
        <div className={styles.container}>
          <p className={styles.eyebrow}>
            {field(
              "introduction",
              "eyebrow",
              "CONNECTING MARKETS",
            )}
          </p>

          <h2>
            <Lines
              value={field(
                "introduction",
                "title",
                "Building Connections\nAcross Borders",
              )}
            />
          </h2>

          <p>
            {field(
              "introduction",
              "description",
              "MILA GLOBAL works to connect motorcycles and related products with growing international markets through sourcing, distribution and long-term trade partnerships.",
            )}
          </p>

          <Link
            href="/products"
            className={styles.link}
          >
            Explore our products →
          </Link>
        </div>
      </section>

      <MarketsBanner content={mapContent} />
      <ContactBanner content={ctaContent} />
    </PublicShell>
  );
}
