
"use client";

import Link from "next/link";
import {
  useEffect,
  useState,
  type ReactNode,
} from "react";

import { getApiUrl } from "../lib/products";

type CmsContent = Record<string, unknown>;

type CmsResponse = {
  pageKey?: string;
  locale?: string;
  sections?: Record<string, CmsContent>;
};

const defaultServices = [
  {
    key: "sourcing",
    title: "Sourcing",
    description:
      "Connecting businesses with reliable products, suppliers and sourcing opportunities across markets.",
  },
  {
    key: "supplyChain",
    title: "Supply Chain",
    description:
      "Coordinating supply flows through reliable partners, efficient processes and consistent execution.",
  },
  {
    key: "distribution",
    title: "Distribution",
    description:
      "Connecting products to growing markets through reliable delivery and coordinated distribution.",
  },
  {
    key: "tradeAdvisory",
    title: "Trade Advisory",
    description:
      "Supporting market entry and growth through practical trade insight and trusted partnerships.",
  },
];

const categories = [
  {
    title: "Motorcycles",
    description:
      "Reliable models for diverse markets across Africa.",
    href: "/products?category=motorcycles",
  },
  {
    title: "Parts & Components",
    description:
      "Essential components for performance and long-term use.",
    href: "/products?category=parts",
  },
  {
    title: "Accessories",
    description:
      "Practical accessories for riders and distribution networks.",
    href: "/products?category=accessories",
  },
];

const defaultContent: Record<string, Record<string, string>> = {
  hero: {
    eyebrow:
      "CONNECTING MARKETS · CREATING OPPORTUNITIES",
    title: "Your Trusted Partner\nin Global Trade",
    description:
      "We connect businesses worldwide through reliable supply, strategic partnerships and sustainable growth.",
    buttonText: "Explore MILA",
    buttonHref: "/about",
  },

  about: {
    eyebrow: "ABOUT MILA GLOBAL",
    title: "Building Bridges\nAcross Markets",
    description:
      "MILA Global connects quality motorcycles and related products with growing markets through reliable sourcing, export coordination and long-term business partnerships.",
    buttonText: "Learn more",
    buttonHref: "/about",
  },

  products: {
    eyebrow: "OUR PRODUCTS",
    title: "Products for Growing Markets",
  },

  markets: {
    eyebrow: "OUR MARKETS",
    title: "A Global\nPresence",
    description:
      "Serving growing markets with local insight, reliable trade coordination and a strong focus on Africa.",
    buttonText: "View our markets",
    buttonHref: "/markets",
  },

  cta: {
    eyebrow: "LET'S WORK TOGETHER",
    title: "Move Business\nBeyond Borders",
    buttonText: "Contact us",
    buttonHref: "/contact",
  },
};

function readContent(
  sections: Record<string, CmsContent>,
  sectionKey: string,
  field: string,
  fallback: string,
): string {
  const value = sections[sectionKey]?.[field];

  return typeof value === "string"
    ? value
    : fallback;
}

function safeHref(
  value: string,
  fallback: string,
): string {
  return /^\/(?!\/)[a-zA-Z0-9/_?=&%-]*$/.test(value)
    ? value
    : fallback;
}

function MultilineTitle({
  text,
}: {
  text: string;
}) {
  return (
    <>
      {text.split("\n").map((line, index) => (
        <span key={index}>
          {index > 0 && <br />}
          {line}
        </span>
      ))}
    </>
  );
}

function Arrow() {
  return (
    <span className="arrow" aria-hidden="true">
      →
    </span>
  );
}

function Logo() {
  return (
    <Link
      href="/"
      className="brand"
      aria-label="MILA GLOBAL Home"
    >
      <svg
        className="brand-icon"
        viewBox="0 0 110 90"
        fill="currentColor"
        aria-hidden="true"
      >
        <path d="M0 86C28 83 41 66 44 40L46 27L58 18V55C58 72 47 83 29 86Z" />
        <path d="M32 86C55 81 63 65 64 43V14L77 5V61C77 73 81 81 91 86Z" />
        <path d="M66 86C77 81 82 71 82 55V2L96 0V63C96 74 101 82 110 86Z" />
      </svg>

      <span className="brand-words">
        <strong>MILA</strong>
        <span>GLOBAL</span>
      </span>
    </Link>
  );
}

function PillLink({
  href,
  children,
  light = false,
}: {
  href: string;
  children: ReactNode;
  light?: boolean;
}) {
  return (
    <Link
      href={href}
      className={`pill-link ${
        light ? "pill-light" : "pill-outline"
      }`}
    >
      <span>{children}</span>
      <Arrow />
    </Link>
  );
}

export default function Home() {
  const [sections, setSections] = useState<
    Record<string, CmsContent>
  >({});

  useEffect(() => {
    const controller = new AbortController();

    async function loadPublishedContent() {
      try {
        const response = await fetch(
          `${getApiUrl()}/site-content/home?locale=en`,
          {
            method: "GET",
            credentials: "omit",
            cache: "no-store",
            signal: controller.signal,
            headers: {
              Accept: "application/json",
            },
          },
        );

        if (!response.ok) {
          throw new Error(
            `CMS API returned ${response.status}`,
          );
        }

        const result: CmsResponse =
          await response.json();

        if (
          controller.signal.aborted ||
          !result.sections ||
          typeof result.sections !== "object" ||
          Array.isArray(result.sections)
        ) {
          return;
        }

        setSections(result.sections);
      } catch {
        // Keep the original Home content if CMS
        // is unavailable or the request fails.
      }
    }

    void loadPublishedContent();

    return () => controller.abort();
  }, []);

  function field(
    sectionKey: string,
    fieldName: string,
    fallback = "",
  ) {
    return readContent(
      sections,
      sectionKey,
      fieldName,
      fallback,
    );
  }

  function sectionField(
    sectionKey: string,
    fieldName: string,
  ) {
    return field(
      sectionKey,
      fieldName,
      defaultContent[sectionKey]?.[fieldName] ?? "",
    );
  }

  function sectionLink(
    sectionKey: string,
    defaultHref: string,
  ) {
    return safeHref(
      sectionField(sectionKey, "buttonHref"),
      defaultHref,
    );
  }

  return (
    <>
      <header className="site-header">
        <div className="container header-inner">
          <Logo />

          <nav
            className="desktop-nav"
            aria-label="Main navigation"
          >
            <Link href="/">Home</Link>
            <Link href="/about">About</Link>
            <Link href="/products">Products</Link>
            <Link href="/markets">Markets</Link>
            <Link href="/contact">Contact</Link>
          </nav>

          <PillLink href="/contact">
            Get in touch
          </PillLink>
        </div>
      </header>

      <main>
        {/* HERO */}

        <section className="hero">
          <div className="container hero-content">
            <p className="eyebrow">
              {sectionField("hero", "eyebrow")}
            </p>

            <h1>
              <MultilineTitle
                text={sectionField("hero", "title")}
              />
            </h1>

            <p className="hero-description">
              {sectionField("hero", "description")}
            </p>

            <PillLink
              href={sectionLink("hero", "/about")}
              light
            >
              {sectionField("hero", "buttonText")}
            </PillLink>
          </div>
        </section>

        {/* SERVICES: preserve original diagonal layout */}

        <section
          className="services"
          aria-label="Our services"
        >
          {defaultServices.map((service, index) => (
            <article
              className={`service-band ${
                index % 2 === 0
                  ? "service-left"
                  : "service-right"
              }`}
              key={service.key}
            >
              <div className="service-panel">
                <div className="service-copy">
                  <h2>
                    {field(
                      service.key,
                      "title",
                      service.title,
                    )}
                  </h2>

                  <p>
                    {field(
                      service.key,
                      "description",
                      service.description,
                    )}
                  </p>
                </div>
              </div>
            </article>
          ))}
        </section>

        {/* ABOUT */}

        <section className="about-section">
          <div className="container about-content">
            <p className="eyebrow">
              {sectionField("about", "eyebrow")}
            </p>

            <h2 className="section-title">
              <MultilineTitle
                text={sectionField("about", "title")}
              />
            </h2>

            <p className="section-description">
              {sectionField("about", "description")}
            </p>

            <PillLink
              href={sectionLink("about", "/about")}
            >
              {sectionField("about", "buttonText")}
            </PillLink>
          </div>
        </section>

        {/* PRODUCTS */}

        <section className="products-section">
          <div className="container">
            <div className="section-heading">
              <div>
                <p className="eyebrow">
                  {sectionField(
                    "products",
                    "eyebrow",
                  )}
                </p>

                <h2 className="section-title">
                  <MultilineTitle
                    text={sectionField(
                      "products",
                      "title",
                    )}
                  />
                </h2>
              </div>

              <Link
                href="/products"
                className="text-link"
              >
                View all products <Arrow />
              </Link>
            </div>

            <div className="product-grid">
              {categories.map((category) => (
                <article
                  className="product-card"
                  key={category.title}
                >
                  <Link
                    href={category.href}
                    className="product-visual"
                    aria-label={`Explore ${category.title}`}
                  />

                  <h3>{category.title}</h3>
                  <p>{category.description}</p>

                  <Link
                    href={category.href}
                    className="product-link"
                  >
                    More details <Arrow />
                  </Link>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* MARKETS */}

        <section className="global-section">
          <div className="container global-content">
            <p className="eyebrow">
              {sectionField("markets", "eyebrow")}
            </p>

            <h2>
              <MultilineTitle
                text={sectionField("markets", "title")}
              />
            </h2>

            <p>
              {sectionField(
                "markets",
                "description",
              )}
            </p>

            <PillLink
              href={sectionLink("markets", "/markets")}
            >
              {sectionField(
                "markets",
                "buttonText",
              )}
            </PillLink>
          </div>
        </section>

        {/* CONTACT CTA */}

        <section className="contact-banner">
          <div className="container contact-content">
            <p className="eyebrow">
              {sectionField("cta", "eyebrow")}
            </p>

            <h2>
              <MultilineTitle
                text={sectionField("cta", "title")}
              />
            </h2>

            <PillLink
              href={sectionLink("cta", "/contact")}
              light
            >
              {sectionField("cta", "buttonText")}
            </PillLink>
          </div>
        </section>
      </main>

      {/* FOOTER */}

      <footer className="site-footer">
        <div className="container footer-inner">
          <div className="footer-main">
            <Logo />

            <p>
              MILA Global connects motorcycles and
              related products with growing
              international markets, with a focus
              on reliable trade and long-term
              business partnerships.
            </p>
          </div>

          <div className="footer-bottom">
            <span>
              © 2026 MILA Global. All rights
              reserved.
            </span>

            <div className="footer-legal">
              <Link href="/privacy">
                Privacy Policy
              </Link>

              <Link href="/terms">
                Terms of Service
              </Link>
            </div>
          </div>
        </div>
      </footer>
    </>
  );
}
