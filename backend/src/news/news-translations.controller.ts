
import {
  Body,
  ConflictException,
  Controller,
  NotFoundException,
  Param,
  ParseUUIDPipe,
  Post,
  UseGuards,
} from '@nestjs/common';
import { DataSource } from 'typeorm';

import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { RolesGuard } from '../auth/guards/roles.guard.js';
import { Roles } from '../auth/decorators/roles.decorator.js';
import { UserRole } from '../users/entities/user.entity.js';

import { News } from './entities/news.entity.js';
import { NewsTranslation } from './entities/news-translation.entity.js';
import { AddNewsTranslationDto } from './dto/add-news-translation.dto.js';
import { NewsService } from './news.service.js';

@Controller('news/admin')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(
  UserRole.ADMIN,
  UserRole.SUPER_ADMIN,
  UserRole.EDITOR,
)
export class NewsTranslationsController {
  constructor(
    private readonly dataSource: DataSource,
    private readonly newsService: NewsService,
  ) {}

  @Post(':id/translations')
  async create(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: AddNewsTranslationDto,
  ) {
    await this.dataSource.transaction(async (manager) => {
      const news = await manager.findOne(News, {
        where: { id },
      });

      if (!news) {
        throw new NotFoundException('NEWS_NOT_FOUND');
      }

      const existing = await manager.findOne(
        NewsTranslation,
        {
          where: {
            newsId: id,
            locale: dto.locale,
          },
        },
      );

      if (existing) {
        throw new ConflictException(
          'NEWS_TRANSLATION_ALREADY_EXISTS',
        );
      }

      const translation = manager.create(
        NewsTranslation,
        {
          newsId: id,
          locale: dto.locale,
          title: dto.title,
          slug: dto.slug,
          excerpt: dto.excerpt,
          content: dto.content,
          seoTitle: dto.seoTitle ?? null,
          seoDescription: dto.seoDescription ?? null,
        },
      );

      try {
        await manager.save(NewsTranslation, translation);
      } catch (error) {
        if (
          typeof error === 'object' &&
          error !== null &&
          'code' in error &&
          error.code === '23505'
        ) {
          throw new ConflictException(
            'NEWS_TRANSLATION_OR_SLUG_ALREADY_EXISTS',
          );
        }

        throw error;
      }
    });

    return this.newsService.findAdminById(id);
  }
}
