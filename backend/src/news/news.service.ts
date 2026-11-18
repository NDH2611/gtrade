import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';

import {
  News,
  NewsStatus,
} from './entities/news.entity.js';

import {
  NewsLocale,
  NewsTranslation,
} from './entities/news-translation.entity.js';

import { CreateNewsDto } from './dto/create-news.dto.js';
import { UpdateNewsDto } from './dto/update-news.dto.js';

@Injectable()
export class NewsService {
  constructor(
    @InjectRepository(News)
    private readonly newsRepository: Repository<News>,

    @InjectRepository(NewsTranslation)
    private readonly translationsRepository: Repository<NewsTranslation>,

    private readonly dataSource: DataSource,
  ) {}

  // =========================
  // PUBLIC
  // =========================

  async findAll(locale: NewsLocale = NewsLocale.VI) {
    return this.translationsRepository.find({
      where: {
        locale,
        news: {
          status: NewsStatus.PUBLISHED,
        },
      },
      relations: {
        news: {
          coverMedia: true,
        },
      },
      order: {
        news: {
          publishedAt: 'DESC',
          createdAt: 'DESC',
        },
      },
    });
  }

  async findFeatured(locale: NewsLocale = NewsLocale.VI) {
    return this.translationsRepository.find({
      where: {
        locale,
        news: {
          status: NewsStatus.PUBLISHED,
          featured: true,
        },
      },
      relations: {
        news: {
          coverMedia: true,
        },
      },
      order: {
        news: {
          publishedAt: 'DESC',
          createdAt: 'DESC',
        },
      },
      take: 6,
    });
  }

  async findBySlug(
    slug: string,
    locale: NewsLocale = NewsLocale.VI,
  ) {
    const translation =
      await this.translationsRepository.findOne({
        where: {
          slug,
          locale,
          news: {
            status: NewsStatus.PUBLISHED,
          },
        },
        relations: {
          news: {
            coverMedia: true,
          },
        },
      });

    if (!translation) {
      throw new NotFoundException('NEWS_NOT_FOUND');
    }

    return translation;
  }

  // =========================
  // ADMIN
  // =========================

  async findAdminAll() {
    return this.newsRepository.find({
      relations: {
        coverMedia: true,
      },
      order: {
        createdAt: 'DESC',
      },
    });
  }

  async findAdminById(id: string) {
    const news = await this.newsRepository.findOne({
      where: { id },
      relations: {
        coverMedia: true,
      },
    });

    if (!news) {
      throw new NotFoundException('NEWS_NOT_FOUND');
    }

    const translations =
      await this.translationsRepository.find({
        where: {
          newsId: id,
        },
      });

    return {
      ...news,
      translations,
    };
  }

  async create(dto: CreateNewsDto) {
    if (!dto.translations?.length) {
      throw new BadRequestException(
        'At least one translation is required',
      );
    }

    const id = await this.dataSource.transaction(async (manager) => {
      const news = manager.create(News, {
        coverMediaId: dto.coverMediaId ?? null,
        status: dto.status ?? NewsStatus.DRAFT,
        featured: dto.featured ?? false,
        publishedAt: dto.publishedAt
          ? new Date(dto.publishedAt)
          : null,
      });

      const savedNews = await manager.save(News, news);

      const translations = dto.translations.map((translation) =>
        manager.create(NewsTranslation, {
          newsId: savedNews.id,
          locale: translation.locale,
          title: translation.title,
          slug: translation.slug,
          excerpt: translation.excerpt,
          content: translation.content,
          seoTitle: translation.seoTitle ?? null,
          seoDescription: translation.seoDescription ?? null,
        }),
      );

      await manager.save(NewsTranslation, translations);

      return savedNews.id;
    });

    return this.findAdminById(id);
  }

  async update(id: string, dto: UpdateNewsDto) {
    await this.dataSource.transaction(async (manager) => {
      const news = await manager.findOne(News, {
        where: { id },
      });

      if (!news) {
        throw new NotFoundException('NEWS_NOT_FOUND');
      }

      const hasTranslationFields = [
        dto.title,
        dto.slug,
        dto.excerpt,
        dto.content,
        dto.seoTitle,
        dto.seoDescription,
      ].some((value) => value !== undefined);

      if (hasTranslationFields && dto.locale === undefined) {
        throw new BadRequestException(
          'locale is required when updating translation',
        );
      }

      if (dto.locale !== undefined) {
        const translation = await manager.findOne(
          NewsTranslation,
          {
            where: {
              newsId: id,
              locale: dto.locale,
            },
          },
        );

        if (!translation) {
          throw new NotFoundException(
            'NEWS_TRANSLATION_NOT_FOUND',
          );
        }

        if (dto.title !== undefined) translation.title = dto.title;
        if (dto.slug !== undefined) translation.slug = dto.slug;
        if (dto.excerpt !== undefined) {
          translation.excerpt = dto.excerpt;
        }
        if (dto.content !== undefined) {
          translation.content = dto.content;
        }
        if (dto.seoTitle !== undefined) {
          translation.seoTitle = dto.seoTitle;
        }
        if (dto.seoDescription !== undefined) {
          translation.seoDescription = dto.seoDescription;
        }

        await manager.save(NewsTranslation, translation);
      }

      if (dto.coverMediaId !== undefined) {
        news.coverMediaId = dto.coverMediaId;
      }
      if (dto.status !== undefined) {
        news.status = dto.status;
      }
      if (dto.featured !== undefined) {
        news.featured = dto.featured;
      }
      if (dto.publishedAt !== undefined) {
        news.publishedAt = dto.publishedAt
          ? new Date(dto.publishedAt)
          : null;
      }

      await manager.save(News, news);
    });

    return this.findAdminById(id);
  }

  async remove(id: string) {
    const news = await this.newsRepository.findOne({
      where: { id },
    });

    if (!news) {
      throw new NotFoundException('NEWS_NOT_FOUND');
    }

    await this.newsRepository.remove(news);

    return {
      message: 'News deleted successfully',
    };
  }
}