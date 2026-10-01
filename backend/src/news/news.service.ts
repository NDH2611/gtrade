import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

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

    const news = this.newsRepository.create({
      coverMediaId: dto.coverMediaId ?? null,
      status: dto.status ?? NewsStatus.DRAFT,
      featured: dto.featured ?? false,
      publishedAt: dto.publishedAt
        ? new Date(dto.publishedAt)
        : null,
    });

    const savedNews = await this.newsRepository.save(news);

    const translations = dto.translations.map(
      (translation) =>
        this.translationsRepository.create({
          newsId: savedNews.id,
          locale: translation.locale,
          title: translation.title,
          slug: translation.slug,
          excerpt: translation.excerpt,
          content: translation.content,
          seoTitle: translation.seoTitle ?? null,
          seoDescription:
            translation.seoDescription ?? null,
        }),
    );

    await this.translationsRepository.save(
      translations,
    );

    return this.findAdminById(savedNews.id);
  }

  async update(
    id: string,
    dto: UpdateNewsDto,
  ) {
    const news = await this.newsRepository.findOne({
      where: { id },
    });

    if (!news) {
      throw new NotFoundException('NEWS_NOT_FOUND');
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

    await this.newsRepository.save(news);

    // Update translation
    if (dto.locale) {
      const translation =
        await this.translationsRepository.findOne({
          where: {
            newsId: id,
            locale: dto.locale as NewsLocale,
          },
        });

      if (!translation) {
        throw new NotFoundException(
          'NEWS_TRANSLATION_NOT_FOUND',
        );
      }

      if (dto.title !== undefined) {
        translation.title = dto.title;
      }

      if (dto.slug !== undefined) {
        translation.slug = dto.slug;
      }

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
        translation.seoDescription =
          dto.seoDescription;
      }

      await this.translationsRepository.save(
        translation,
      );
    }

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