import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';

import { NewsService } from './news.service.js';
import { CreateNewsDto } from './dto/create-news.dto.js';
import { UpdateNewsDto } from './dto/update-news.dto.js';

import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { RolesGuard } from '../auth/guards/roles.guard.js';
import { Roles } from '../auth/decorators/roles.decorator.js';

import {
  UserRole,
} from '../users/entities/user.entity.js';

import {
  NewsLocale,
} from './entities/news-translation.entity.js';

@Controller('news')
export class NewsController {
  constructor(
    private readonly newsService: NewsService,
  ) {}

  // =========================
  // PUBLIC
  // =========================

  @Get()
  findAll(
    @Query('locale')
    locale: NewsLocale = NewsLocale.VI,
  ) {
    return this.newsService.findAll(locale);
  }

  @Get('featured')
  findFeatured(
    @Query('locale')
    locale: NewsLocale = NewsLocale.VI,
  ) {
    return this.newsService.findFeatured(locale);
  }

  @Get('slug/:slug')
  findBySlug(
    @Param('slug') slug: string,
    @Query('locale')
    locale: NewsLocale = NewsLocale.VI,
  ) {
    return this.newsService.findBySlug(
      slug,
      locale,
    );
  }

  // =========================
  // ADMIN
  // =========================

  @Get('admin/all')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(
    UserRole.EDITOR,
    UserRole.ADMIN,
    UserRole.SUPER_ADMIN,
  )
  findAdminAll() {
    return this.newsService.findAdminAll();
  }

  @Get('admin/:id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(
    UserRole.EDITOR,
    UserRole.ADMIN,
    UserRole.SUPER_ADMIN,
  )
  findAdminById(
    @Param('id') id: string,
  ) {
    return this.newsService.findAdminById(id);
  }

  @Post()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(
    UserRole.EDITOR,
    UserRole.ADMIN,
    UserRole.SUPER_ADMIN,
  )
  create(
    @Body() dto: CreateNewsDto,
  ) {
    return this.newsService.create(dto);
  }

  @Patch(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(
    UserRole.EDITOR,
    UserRole.ADMIN,
    UserRole.SUPER_ADMIN,
  )
  update(
    @Param('id') id: string,
    @Body() dto: UpdateNewsDto,
  ) {
    return this.newsService.update(id, dto);
  }

  @Delete(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(
    UserRole.ADMIN,
    UserRole.SUPER_ADMIN,
  )
  remove(
    @Param('id') id: string,
  ) {
    return this.newsService.remove(id);
  }
}