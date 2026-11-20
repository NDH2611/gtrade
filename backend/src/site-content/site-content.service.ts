
import { randomUUID } from "node:crypto";
import {
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";

import {
  SiteContent,
  SiteLocale,
  type SiteContentVersion,
} from "./entities/site-content.entity.js";

import {
  validateContent,
  validateSection,
} from "./site-content.registry.js";

const MAX_HISTORY = 2;

@Injectable()
export class SiteContentService {
  constructor(
    @InjectRepository(SiteContent)
    private readonly repository: Repository<SiteContent>,
  ) {}

  async getPublishedPage(
    pageKey: string,
    locale: SiteLocale,
  ) {
    const records = await this.repository.find({
      where: { pageKey, locale },
      order: { createdAt: "ASC" },
    });

    const sections: Record<
      string,
      Record<string, unknown>
    > = {};

    for (const record of records) {
      if (record.published !== null) {
        sections[record.sectionKey] =
          record.published;
      }
    }

    return { pageKey, locale, sections };
  }

  async getAdminPage(
    pageKey: string,
    locale: SiteLocale,
  ) {
    return this.repository.find({
      where: { pageKey, locale },
      order: { createdAt: "ASC" },
    });
  }

  async saveDraft(
    pageKey: string,
    sectionKey: string,
    locale: SiteLocale,
    content: Record<string, unknown>,
  ) {
    validateContent(
      pageKey,
      sectionKey,
      content,
    );

    let record = await this.repository.findOne({
      where: {
        pageKey,
        sectionKey,
        locale,
      },
    });

    if (!record) {
      record = this.repository.create({
        pageKey,
        sectionKey,
        locale,
        draft: content,
        published: null,
        publishedAt: null,
        history: [],
      });
    } else {
      record.draft = content;
    }

    return this.repository.save(record);
  }

  async publish(
    pageKey: string,
    sectionKey: string,
    locale: SiteLocale,
  ) {
    validateSection(pageKey, sectionKey);

    const record = await this.repository.findOne({
      where: {
        pageKey,
        sectionKey,
        locale,
      },
    });

    if (!record) {
      throw new NotFoundException(
        "Save a draft before publishing",
      );
    }

    validateContent(
      pageKey,
      sectionKey,
      record.draft,
    );

    const changed =
      JSON.stringify(record.published) !==
      JSON.stringify(record.draft);

    if (!changed) {
      return record;
    }

    if (record.published !== null) {
      const previous: SiteContentVersion = {
        id: randomUUID(),
        content: structuredClone(
          record.published,
        ),
        publishedAt:
          record.publishedAt?.toISOString() ??
          new Date().toISOString(),
      };

      record.history = [
        previous,
        ...(record.history ?? []),
      ].slice(0, MAX_HISTORY);
    }

    record.published = structuredClone(
      record.draft,
    );
    record.publishedAt = new Date();

    return this.repository.save(record);
  }

  async unpublish(
    pageKey: string,
    sectionKey: string,
    locale: SiteLocale,
  ) {
    validateSection(pageKey, sectionKey);

    const record = await this.repository.findOne({
      where: {
        pageKey,
        sectionKey,
        locale,
      },
    });

    if (!record) {
      throw new NotFoundException(
        "Content record not found",
      );
    }

    record.published = null;
    record.publishedAt = null;

    // Do not delete version history.
    return this.repository.save(record);
  }

  async restoreDraft(
    pageKey: string,
    sectionKey: string,
    locale: SiteLocale,
    versionId: string,
  ) {
    validateSection(pageKey, sectionKey);

    const record = await this.repository.findOne({
      where: {
        pageKey,
        sectionKey,
        locale,
      },
    });

    if (!record) {
      throw new NotFoundException(
        "Content record not found",
      );
    }

    const version = (record.history ?? []).find(
      (item) => item.id === versionId,
    );

    if (!version) {
      throw new NotFoundException(
        "Version not found",
      );
    }

    validateContent(
      pageKey,
      sectionKey,
      version.content,
    );

    // Restoring does not affect the live website.
    record.draft = structuredClone(
      version.content,
    );

    return this.repository.save(record);
  }
}
