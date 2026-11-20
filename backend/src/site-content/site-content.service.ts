
import {
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";

import {
  SiteContent,
  SiteLocale,
} from "./entities/site-content.entity.js";

import {
  validateContent,
  validateSection,
} from "./site-content.registry.js";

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
      where: {
        pageKey,
        locale,
      },
      order: {
        createdAt: "ASC",
      },
    });

    const sections: Record<
      string,
      Record<string, unknown>
    > = {};

    for (const record of records) {
      if (record.published !== null) {
        sections[record.sectionKey] = record.published;
      }
    }

    return {
      pageKey,
      locale,
      sections,
    };
  }

  async getAdminPage(
    pageKey: string,
    locale: SiteLocale,
  ) {
    return this.repository.find({
      where: {
        pageKey,
        locale,
      },
      order: {
        createdAt: "ASC",
      },
    });
  }

  async saveDraft(
    pageKey: string,
    sectionKey: string,
    locale: SiteLocale,
    content: Record<string, unknown>,
  ) {
    validateContent(pageKey, sectionKey, content);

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

    record.published = structuredClone(record.draft);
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

    return this.repository.save(record);
  }
}
