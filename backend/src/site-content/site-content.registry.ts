
import { BadRequestException } from "@nestjs/common";

export const SITE_SECTIONS = {
  home: {
    hero: [
      "eyebrow",
      "title",
      "description",
      "buttonText",
      "buttonHref",
      "backgroundImage",
    ],
    sourcing: ["title", "description"],
    supplyChain: ["title", "description"],
    distribution: ["title", "description"],
    tradeAdvisory: ["title", "description"],
    about: [
      "eyebrow",
      "title",
      "description",
      "buttonText",
      "buttonHref",
    ],
    products: ["eyebrow", "title", "description"],
    markets: [
      "eyebrow",
      "title",
      "description",
      "buttonText",
      "buttonHref",
      "backgroundImage",
    ],
    cta: [
      "eyebrow",
      "title",
      "buttonText",
      "buttonHref",
      "backgroundImage",
    ],
  },

  about: {
    hero: ["eyebrow", "title", "description"],
    introduction: ["eyebrow", "title", "description"],
    capabilities: ["eyebrow", "title", "description"],
    markets: [
      "eyebrow",
      "title",
      "description",
      "backgroundImage",
    ],
    cta: [
      "eyebrow",
      "title",
      "buttonText",
      "buttonHref",
      "backgroundImage",
    ],
  },

  markets: {
    hero: ["eyebrow", "title", "description"],
    introduction: ["eyebrow", "title", "description"],
    map: [
      "eyebrow",
      "title",
      "description",
      "backgroundImage",
    ],
    cta: [
      "eyebrow",
      "title",
      "buttonText",
      "buttonHref",
      "backgroundImage",
    ],
  },
  contact: {
    hero: ["eyebrow", "title", "description"],
    introduction: ["eyebrow", "title", "description"],
    form: ["title", "description"],
  },
  products: {
    hero: ["eyebrow", "title", "description"],
  },
  news: {
    hero: ["eyebrow", "title", "description"],
  },
  footer: {
    main: ["description", "copyright", "privacyText", "termsText"],
  },
} as const;

export type SitePageKey = keyof typeof SITE_SECTIONS;

export function validateSection(
  pageKey: string,
  sectionKey: string,
): readonly string[] {
  const page = SITE_SECTIONS[
    pageKey as SitePageKey
  ] as Record<string, readonly string[]> | undefined;

  const fields = page?.[sectionKey];

  if (!fields) {
    throw new BadRequestException(
      "Unsupported page or section",
    );
  }

  return fields;
}

export function validateContent(
  pageKey: string,
  sectionKey: string,
  content: Record<string, unknown>,
): void {
  const allowed = validateSection(pageKey, sectionKey);

  if (
    !content ||
    typeof content !== "object" ||
    Array.isArray(content)
  ) {
    throw new BadRequestException(
      "Content must be an object",
    );
  }

  if (JSON.stringify(content).length > 20000) {
    throw new BadRequestException(
      "Content exceeds maximum size",
    );
  }

  for (const [field, value] of Object.entries(content)) {
    if (!allowed.includes(field)) {
      throw new BadRequestException(
        `Field "${field}" is not editable`,
      );
    }

    if (
      typeof value !== "string" ||
      value.length > 5000
    ) {
      throw new BadRequestException(
        `Invalid value for "${field}"`,
      );
    }

    if (
      field === "backgroundImage" &&
      value !== "" &&
      !/^\/(?:uploads|images)\/[a-zA-Z0-9/_-]+\.(?:png|jpg|jpeg|webp)$/i.test(
        value,
      )
    ) {
      throw new BadRequestException(
        "Invalid background image path",
      );
    }

    if (
      field === "buttonHref" &&
      value !== "" &&
      !/^\/(?!\/)[a-zA-Z0-9/_?=&%-]*$/.test(value)
    ) {
      throw new BadRequestException(
        "Button link must be a local website path",
      );
    }
  }
}
