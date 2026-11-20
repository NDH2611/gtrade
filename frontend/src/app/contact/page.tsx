
"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { getApiUrl } from "../../lib/products";
import styles from "./contact.module.css";

type ContactForm = {
  name: string;
  company: string;
  email: string;
  phone: string;
  country: string;
  message: string;
  website: string;
};

type SubmitStatus = "idle" | "success" | "error";

const initialForm: ContactForm = {
  name: "",
  company: "",
  email: "",
  phone: "",
  country: "",
  message: "",
  website: "",
};

const uuidPattern =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function Brand() {
  return (
    <Link
      href="/"
      className={styles.brand}
      aria-label="MILA GLOBAL Home"
    >
      <svg
        className={styles.brandIcon}
        viewBox="0 0 110 90"
        fill="currentColor"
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

function errorMessage(status: number): string {
  if (status === 429) {
    return "Too many requests. Please try again later.";
  }
  if (status === 400) {
    return "Please check your information and try again.";
  }
  if (status === 404) {
    return "The selected product is unavailable.";
  }
  return "Unable to send your message. Please try again.";
}

export default function ContactPage() {
  const [form, setForm] = useState<ContactForm>(initialForm);
  const [submitting, setSubmitting] = useState(false);
  const [status, setStatus] = useState<SubmitStatus>("idle");
  const [error, setError] = useState("");

  function updateField(
    field: keyof ContactForm,
    value: string,
  ) {
    setForm((current) => ({
      ...current,
      [field]: value,
    }));
    setStatus("idle");
    setError("");
  }

  async function handleSubmit(
    event: FormEvent<HTMLFormElement>,
  ) {
    event.preventDefault();
    if (submitting) return;

    const name = form.name.trim();
    const email = form.email.trim();
    const message = form.message.trim();

    if (!name || !email || !message) {
      setStatus("error");
      setError("Please complete all required fields.");
      return;
    }

    const parameters = new URLSearchParams(
      window.location.search,
    );
    const requestedProductId = parameters.get("productId");

    if (
      requestedProductId &&
      !uuidPattern.test(requestedProductId)
    ) {
      setStatus("error");
      setError("Invalid product reference.");
      return;
    }

    const payload: Record<string, string> = {
      name,
      email,
      message,
      source: requestedProductId
        ? "product_detail"
        : "contact_form",
    };

    for (const field of [
      "company",
      "phone",
      "country",
    ] as const) {
      const value = form[field].trim();
      if (value) payload[field] = value;
    }

    if (requestedProductId) {
      payload.productId = requestedProductId;
    }

    // Honeypot is normally empty.
    if (form.website.trim()) {
      payload.website = form.website.trim();
    }

    setSubmitting(true);
    setStatus("idle");
    setError("");

    try {
      const response = await fetch(
        `${getApiUrl()}/leads`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Accept: "application/json",
          },
          credentials: "omit",
          body: JSON.stringify(payload),
        },
      );

      if (!response.ok) {
        throw new Error(errorMessage(response.status));
      }

      setForm(initialForm);
      setStatus("success");
    } catch (cause) {
      setStatus("error");
      setError(
        cause instanceof Error
          ? cause.message
          : "Unable to send your message.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <div className={styles.container}>
          <div className={styles.headerInner}>
            <Brand />

            <nav
              className={styles.nav}
              aria-label="Main navigation"
            >
              <Link href="/">Home</Link>
              <Link href="/about">About</Link>
              <Link href="/products">Products</Link>
              <Link href="/markets">Markets</Link>
              <Link href="/contact" aria-current="page">
                Contact
              </Link>
            </nav>

            <Link
              href="/contact"
              className={styles.headerButton}
            >
              Get in touch
              <span aria-hidden="true">→</span>
            </Link>
          </div>
        </div>
      </header>

      <main>
        <section className={styles.hero}>
          <div className={styles.container}>
            <div className={styles.heroContent}>
              <p className={styles.eyebrow}>
                LET&apos;S WORK TOGETHER
              </p>

              <h1>
                Move Business
                <br />
                Beyond Borders
              </h1>

              <p className={styles.heroDescription}>
                Connect with MILA GLOBAL to explore
                products, sourcing opportunities and
                long-term business partnerships.
              </p>

              <Link href="/" className={styles.backLink}>
                Back to home
                <span aria-hidden="true">→</span>
              </Link>
            </div>
          </div>
        </section>

        <section className={styles.contactSection}>
          <div className={styles.container}>
            <div className={styles.contactGrid}>
              <div className={styles.intro}>
                <p className={styles.sectionEyebrow}>
                  CONTACT MILA GLOBAL
                </p>

                <h2>
                  Let&apos;s start a
                  <br />
                  conversation.
                </h2>

                <p>
                  Tell us about your business needs
                  and the opportunities you are
                  exploring. Our team can review
                  your inquiry and follow up.
                </p>
              </div>

              <div className={styles.formPanel}>
                <h2>Send us a message</h2>
                <p className={styles.formDescription}>
                  Fields marked with * are required.
                </p>

                <form
                  className={styles.form}
                  onSubmit={handleSubmit}
                >
                  <div className={styles.formRow}>
                    <label className={styles.field}>
                      <span>Full name *</span>
                      <input
                        name="name"
                        type="text"
                        autoComplete="name"
                        required
                        maxLength={150}
                        value={form.name}
                        onChange={(event) =>
                          updateField("name", event.target.value)
                        }
                        placeholder="Your full name"
                      />
                    </label>

                    <label className={styles.field}>
                      <span>Email address *</span>
                      <input
                        name="email"
                        type="email"
                        autoComplete="email"
                        required
                        maxLength={254}
                        value={form.email}
                        onChange={(event) =>
                          updateField("email", event.target.value)
                        }
                        placeholder="you@company.com"
                      />
                    </label>
                  </div>

                  <div className={styles.formRow}>
                    <label className={styles.field}>
                      <span>Company</span>
                      <input
                        name="company"
                        type="text"
                        autoComplete="organization"
                        maxLength={200}
                        value={form.company}
                        onChange={(event) =>
                          updateField(
                            "company",
                            event.target.value,
                          )
                        }
                        placeholder="Company name"
                      />
                    </label>

                    <label className={styles.field}>
                      <span>Phone</span>
                      <input
                        name="phone"
                        type="tel"
                        autoComplete="tel"
                        maxLength={40}
                        value={form.phone}
                        onChange={(event) =>
                          updateField("phone", event.target.value)
                        }
                        placeholder="Phone number"
                      />
                    </label>
                  </div>

                  <label className={styles.field}>
                    <span>Country</span>
                    <input
                      name="country"
                      type="text"
                      autoComplete="country-name"
                      maxLength={100}
                      value={form.country}
                      onChange={(event) =>
                        updateField(
                          "country",
                          event.target.value,
                        )
                      }
                      placeholder="Your country"
                    />
                  </label>

                  <label className={styles.field}>
                    <span>Message *</span>
                    <textarea
                      name="message"
                      required
                      rows={7}
                      maxLength={5000}
                      value={form.message}
                      onChange={(event) =>
                        updateField(
                          "message",
                          event.target.value,
                        )
                      }
                      placeholder="Tell us about your inquiry..."
                    />
                  </label>

                  <div
                    className={styles.honeypot}
                    aria-hidden="true"
                  >
                    <label htmlFor="contact-website">
                      Website
                    </label>
                    <input
                      id="contact-website"
                      name="website"
                      type="text"
                      tabIndex={-1}
                      autoComplete="off"
                      value={form.website}
                      onChange={(event) =>
                        updateField(
                          "website",
                          event.target.value,
                        )
                      }
                    />
                  </div>

                  {status === "success" && (
                    <p
                      className={styles.success}
                      role="status"
                    >
                      Your message has been sent
                      successfully. Thank you for
                      contacting MILA GLOBAL.
                    </p>
                  )}

                  {status === "error" && (
                    <p
                      className={styles.error}
                      role="alert"
                    >
                      {error}
                    </p>
                  )}

                  <button
                    type="submit"
                    className={styles.submitButton}
                    disabled={submitting}
                  >
                    {submitting
                      ? "Sending..."
                      : "Send message"}

                    {!submitting && (
                      <span aria-hidden="true">→</span>
                    )}
                  </button>
                </form>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className={styles.footer}>
        <div className={styles.container}>
          <div className={styles.footerMain}>
            <Brand />
            <p>
              MILA Global connects motorcycles
              and related products with growing
              international markets.
            </p>
          </div>

          <div className={styles.footerBottom}>
            <span>
              © 2026 MILA Global. All rights reserved.
            </span>

            <div>
              <Link href="/privacy">Privacy Policy</Link>
              <Link href="/terms">Terms of Service</Link>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
