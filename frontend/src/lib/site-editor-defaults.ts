
export type EditorPage = "home" | "about" | "markets" | "contact" | "products" | "news" | "footer";
export type EditorLocale = "en" | "vi";
export type EditorContent = Record<string, string>;

export type EditorSection = {
  key: string;
  label: string;
  defaults: EditorContent;
};

export const EDITOR_PAGES: Record<
  EditorPage,
  EditorSection[]
> = {
  home: [
    {
      key: "hero",
      label: "Hero",
      defaults: {
        eyebrow:
          "CONNECTING MARKETS · CREATING OPPORTUNITIES",
        title: "Your Trusted Partner\nin Global Trade",
        description:
          "We connect businesses worldwide through reliable supply, strategic partnerships and sustainable growth.",
        buttonText: "Explore MILA",
        buttonHref: "/about",
        backgroundImage: "",
      },
    },
    {
      key: "sourcing",
      label: "Sourcing",
      defaults: {
        title: "Sourcing",
        description:
          "Connecting businesses with reliable products, suppliers and sourcing opportunities across markets.",
      },
    },
    {
      key: "supplyChain",
      label: "Supply Chain",
      defaults: {
        title: "Supply Chain",
        description:
          "Coordinating supply flows through reliable partners, efficient processes and consistent execution.",
      },
    },
    {
      key: "distribution",
      label: "Distribution",
      defaults: {
        title: "Distribution",
        description:
          "Connecting products to growing markets through reliable delivery and coordinated distribution.",
      },
    },
    {
      key: "tradeAdvisory",
      label: "Trade Advisory",
      defaults: {
        title: "Trade Advisory",
        description:
          "Supporting market entry and growth through practical trade insight and trusted partnerships.",
      },
    },
    {
      key: "about",
      label: "About",
      defaults: {
        eyebrow: "ABOUT MILA GLOBAL",
        title: "Building Bridges\nAcross Markets",
        description:
          "MILA Global connects quality motorcycles and related products with growing markets through reliable sourcing, export coordination and long-term business partnerships.",
        buttonText: "Learn more",
        buttonHref: "/about",
      },
    },
    {
      key: "products",
      label: "Products",
      defaults: {
        eyebrow: "OUR PRODUCTS",
        title: "Products for Growing Markets",
        description: "",
      },
    },
    {
      key: "markets",
      label: "Markets",
      defaults: {
        eyebrow: "OUR MARKETS",
        title: "A Global\nPresence",
        description:
          "Serving growing markets with local insight, reliable trade coordination and a strong focus on Africa.",
        buttonText: "View our markets",
        buttonHref: "/markets",
        backgroundImage: "",
      },
    },
    {
      key: "cta",
      label: "Contact CTA",
      defaults: {
        eyebrow: "LET'S WORK TOGETHER",
        title: "Move Business\nBeyond Borders",
        buttonText: "Contact us",
        buttonHref: "/contact",
        backgroundImage: "",
      },
    },
  ],

  about: [
    {
      key: "hero",
      label: "Hero",
      defaults: {
        eyebrow: "ABOUT MILA GLOBAL",
        title: "Building Bridges\nAcross Markets",
        description:
          "MILA GLOBAL connects quality motorcycles and related products with growing markets through reliable sourcing, export coordination and long-term business partnerships.",
      },
    },
    {
      key: "introduction",
      label: "Introduction",
      defaults: {
        eyebrow: "WHO WE ARE",
        title:
          "Your Trusted Partner\nin Global Trade",
        description:
          "MILA GLOBAL connects motorcycles and related products with international markets, focusing on reliable trade and long-term business partnerships.\n\nOur work brings together sourcing, supply chain coordination, distribution and practical market insights.",
      },
    },
    {
      key: "capabilities",
      label: "Capabilities",
      defaults: {
        eyebrow: "WHAT WE DO",
        title:
          "Connecting Business Opportunities",
        description: "",
      },
    },
    {
      key: "markets",
      label: "Markets",
      defaults: {
        eyebrow: "OUR MARKETS",
        title: "A Global\nPresence",
        description:
          "Serving growing markets with local insight, reliable trade coordination and a strong focus on Africa.",
        backgroundImage: "",
      },
    },
    {
      key: "cta",
      label: "Contact CTA",
      defaults: {
        eyebrow: "LET'S WORK TOGETHER",
        title: "Move Business\nBeyond Borders",
        buttonText: "Contact us",
        buttonHref: "/contact",
        backgroundImage: "",
      },
    },
  ],

  markets: [
    {
      key: "hero",
      label: "Hero",
      defaults: {
        eyebrow: "OUR MARKETS",
        title: "A Global\nPresence",
        description:
          "Serving growing markets with local insight, reliable trade coordination and a strong focus on Africa.",
      },
    },
    {
      key: "introduction",
      label: "Introduction",
      defaults: {
        eyebrow: "CONNECTING MARKETS",
        title:
          "Building Connections\nAcross Borders",
        description:
          "MILA GLOBAL works to connect motorcycles and related products with growing international markets through sourcing, distribution and long-term trade partnerships.",
      },
    },
    {
      key: "map",
      label: "World Map",
      defaults: {
        eyebrow: "OUR MARKETS",
        title: "A Global\nPresence",
        description:
          "Serving growing markets with local insight, reliable trade coordination and a strong focus on Africa.",
        backgroundImage: "",
      },
    },
    {
      key: "cta",
      label: "Contact CTA",
      defaults: {
        eyebrow: "LET'S WORK TOGETHER",
        title: "Move Business\nBeyond Borders",
        buttonText: "Contact us",
        buttonHref: "/contact",
        backgroundImage: "",
      },
    },
  ],
  contact: [
    { key: "hero", label: "Hero", defaults: {
      eyebrow: "LET'S WORK TOGETHER",
      title: "Move Business\nBeyond Borders",
      description: "Connect with MILA GLOBAL to explore products, sourcing opportunities and long-term business partnerships.",
    } },
    { key: "introduction", label: "Contact introduction", defaults: {
      eyebrow: "CONTACT MILA GLOBAL",
      title: "Let's start a\nconversation.",
      description: "Tell us about your business needs and the opportunities you are exploring. Our team can review your inquiry and follow up.",
    } },
    { key: "form", label: "Contact form heading", defaults: {
      title: "Send us a message",
      description: "Fields marked with * are required.",
    } },
  ],
  products: [
    { key: "hero", label: "Products hero", defaults: {
      eyebrow: "OUR PRODUCTS",
      title: "Products for Growing Markets",
      description: "Explore motorcycles, components and accessories for international markets.",
    } },
  ],
  news: [
    { key: "hero", label: "News hero", defaults: {
      eyebrow: "MILA GLOBAL NEWS",
      title: "News & Updates",
      description: "Explore the latest news and updates published by MILA GLOBAL.",
    } },
  ],
  footer: [
    { key: "main", label: "Global Footer", defaults: {
      description: "MILA Global connects motorcycles and related products with growing international markets, with a focus on reliable trade and long-term business partnerships.",
      copyright: "© 2026 MILA Global. All rights reserved.",
      privacyText: "Privacy Policy",
      termsText: "Terms of Service",
    } },
  ],
};

export const EDITOR_FIELD_LABELS: Record<string, string> = {
  eyebrow: "Small heading",
  title: "Title",
  description: "Description",
  buttonText: "Button text",
  buttonHref: "Button link",
  backgroundImage: "Background image",
  copyright: "Copyright text",
  privacyText: "Privacy link label",
  termsText: "Terms link label",
};

export function getEditorDefaults(
  section: EditorSection,
  locale: EditorLocale,
): EditorContent {
  // Vietnamese page translations are not yet fully
  // implemented. Do not silently copy English text
  // into Vietnamese CMS records.
  if (locale === "vi") {
    return Object.fromEntries(
      Object.keys(section.defaults).map((key) => [key, ""]),
    );
  }

  return { ...section.defaults };
}

export function getEditableContent(
  section: EditorSection,
  locale: EditorLocale,
  published?: EditorContent | null,
  draft?: EditorContent | null,
): EditorContent {
  return {
    ...getEditorDefaults(section, locale),
    ...(published ?? {}),
    ...(draft ?? {}),
  };
}
