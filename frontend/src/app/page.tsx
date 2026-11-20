
import Link from "next/link";

const services = [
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

function Arrow() {
  return <span className="arrow" aria-hidden="true">→</span>;
}

function Logo() {
  return (
    <Link href="/" className="brand" aria-label="MILA GLOBAL Home">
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
  children: React.ReactNode;
  light?: boolean;
}) {
  return (
    <Link
      href={href}
      className={`pill-link ${light ? "pill-light" : "pill-outline"}`}
    >
      <span>{children}</span>
      <Arrow />
    </Link>
  );
}

export default function Home() {
  return (
    <>
      <header className="site-header">
        <div className="container header-inner">
          <Logo />

          <nav className="desktop-nav" aria-label="Main navigation">
            <Link href="/">Home</Link>
            <Link href="/about">About</Link>
            <Link href="/products">Products</Link>
            <Link href="/markets">Markets</Link>
            <Link href="/contact">Contact</Link>
          </nav>

          <PillLink href="/contact">Get in touch</PillLink>
        </div>
      </header>

      <main>
        <section className="hero">
          <div className="container hero-content">
            <p className="eyebrow">
              CONNECTING MARKETS · CREATING OPPORTUNITIES
            </p>

            <h1>
              Your Trusted Partner
              <br />
              in Global Trade
            </h1>

            <p className="hero-description">
              We connect businesses worldwide through reliable supply,
              strategic partnerships and sustainable growth.
            </p>

            <PillLink href="/about" light>
              Explore MILA
            </PillLink>
          </div>
        </section>

        <section className="services" aria-label="Our services">
          {services.map((service, index) => (
            <article
              className={`service-band ${
                index % 2 === 0 ? "service-left" : "service-right"
              }`}
              key={service.title}
            >
              <div className="service-panel">
                <div className="service-copy">
                  <h2>{service.title}</h2>
                  <p>{service.description}</p>
                </div>
              </div>
            </article>
          ))}
        </section>

        <section className="about-section">
          <div className="container about-content">
            <p className="eyebrow">ABOUT MILA GLOBAL</p>

            <h2 className="section-title">
              Building Bridges
              <br />
              Across Markets
            </h2>

            <p className="section-description">
              MILA Global connects quality motorcycles and related
              products with growing markets through reliable sourcing,
              export coordination and long-term business partnerships.
            </p>

            <PillLink href="/about">Learn more</PillLink>
          </div>
        </section>

        <section className="products-section">
          <div className="container">
            <div className="section-heading">
              <div>
                <p className="eyebrow">OUR PRODUCTS</p>
                <h2 className="section-title">
                  Products for Growing Markets
                </h2>
              </div>

              <Link href="/products" className="text-link">
                View all products <Arrow />
              </Link>
            </div>

            <div className="product-grid">
              {categories.map((category) => (
                <article className="product-card" key={category.title}>
                  <Link
                    href={category.href}
                    className="product-visual"
                    aria-label={`Explore ${category.title}`}
                  />

                  <h3>{category.title}</h3>
                  <p>{category.description}</p>

                  <Link href={category.href} className="product-link">
                    More details <Arrow />
                  </Link>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className="global-section">
          <div className="container global-content">
            <p className="eyebrow">OUR MARKETS</p>

            <h2>
              A Global
              <br />
              Presence
            </h2>

            <p>
              Serving growing markets with local insight, reliable trade
              coordination and a strong focus on Africa.
            </p>

            <PillLink href="/markets">View our markets</PillLink>
          </div>
        </section>

        <section className="contact-banner">
          <div className="container contact-content">
            <p className="eyebrow">LET&apos;S WORK TOGETHER</p>

            <h2>
              Move Business
              <br />
              Beyond Borders
            </h2>

            <PillLink href="/contact" light>
              Contact us
            </PillLink>
          </div>
        </section>
      </main>

      <footer className="site-footer">
        <div className="container footer-inner">
          <div className="footer-main">
            <Logo />

            <p>
              MILA Global connects motorcycles and related products with
              growing international markets, with a focus on reliable
              trade and long-term business partnerships.
            </p>
          </div>

          <div className="footer-bottom">
            <span>© 2026 MILA Global. All rights reserved.</span>

            <div className="footer-legal">
              <Link href="/privacy">Privacy Policy</Link>
              <Link href="/terms">Terms of Service</Link>
            </div>
          </div>
        </div>
      </footer>
    </>
  );
}
