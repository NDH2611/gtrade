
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

const capabilities = [
  {
    title: "Sourcing",
    description:
      "Connecting businesses with reliable products, suppliers and sourcing opportunities across markets.",
  },
  {
    title: "Supply Chain",
    description:
      "Coordinating supply flows through reliable partners, efficient processes and consistent execution.",
  },
  {
    title: "Distribution",
    description:
      "Connecting products to growing markets through reliable delivery and coordinated distribution.",
  },
  {
    title: "Trade Advisory",
    description:
      "Supporting market entry and growth through practical trade insight and trusted partnerships.",
  },
];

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

export default function AboutPage() {
  const [locale] = useSiteLocale();
  const sections = usePublishedSections("about", locale);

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

  const marketsContent = {
    eyebrow: field(
      "markets",
      "eyebrow",
      "OUR MARKETS",
    ),
    title: field(
      "markets",
      "title",
      "A Global\nPresence",
    ),
    description: field(
      "markets",
      "description",
      "Serving growing markets with local insight, reliable trade coordination and a strong focus on Africa.",
    ),
    buttonHref: "/markets",
    buttonText: "View our markets",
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
    <PublicShell active="about" locale={locale}>
      <PageHero
        eyebrow={field(
          "hero",
          "eyebrow",
          "ABOUT MILA GLOBAL",
        )}
        title={
          <Lines
            value={field(
              "hero",
              "title",
              "Building Bridges\nAcross Markets",
            )}
          />
        }
        description={field(
          "hero",
          "description",
          "MILA GLOBAL connects quality motorcycles and related products with growing markets through reliable sourcing, export coordination and long-term business partnerships.",
        )}
      />

      <section className={styles.intro}>
        <div className={styles.container}>
          <div className={styles.introGrid}>
            <div>
              <p className={styles.eyebrow}>
                {field(
                  "introduction",
                  "eyebrow",
                  "WHO WE ARE",
                )}
              </p>

              <h2>
                <Lines
                  value={field(
                    "introduction",
                    "title",
                    "Your Trusted Partner\nin Global Trade",
                  )}
                />
              </h2>
            </div>

            <div className={styles.introText}>
              {sections.introduction &&
              typeof sections.introduction.description ===
                "string" ? (
                <p>
                  {field(
                    "introduction",
                    "description",
                    "",
                  )}
                </p>
              ) : (
                <>
                  <p>
                    MILA GLOBAL connects motorcycles
                    and related products with
                    international markets, focusing
                    on reliable trade and long-term
                    business partnerships.
                  </p>

                  <p>
                    Our work brings together
                    sourcing, supply chain
                    coordination, distribution
                    and practical market insights.
                  </p>
                </>
              )}

              <Link
                href="/products"
                className={styles.link}
              >
                Explore our products →
              </Link>
            </div>
          </div>
        </div>
      </section>

      <section className={styles.capabilities}>
        <div className={styles.container}>
          <p className={styles.eyebrow}>
            {field(
              "capabilities",
              "eyebrow",
              "WHAT WE DO",
            )}
          </p>

          <h2 className={styles.sectionTitle}>
            <Lines
              value={field(
                "capabilities",
                "title",
                "Connecting Business Opportunities",
              )}
            />
          </h2>

          {typeof sections.capabilities?.description ===
            "string" && (
            <p className={styles.eyebrow}>
              {field(
                "capabilities",
                "description",
                "",
              )}
            </p>
          )}

          <div className={styles.grid}>
            {capabilities.map((item, index) => (
              <article
                key={item.title}
                className={styles.card}
              >
                <span className={styles.number}>
                  {String(index + 1).padStart(2, "0")}
                </span>

                <h3>{item.title}</h3>
                <p>{item.description}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <MarketsBanner content={marketsContent} />
      <ContactBanner content={ctaContent} />
    </PublicShell>
  );
}
