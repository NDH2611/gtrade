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

import { ProductsService } from './products.service.js';
import { CreateProductDto } from './dto/create-product.dto.js';
import { UpdateProductDto } from './dto/update-product.dto.js';
import { AddProductTranslationDto } from './dto/add-product-translation.dto.js';

import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { RolesGuard } from '../auth/guards/roles.guard.js';
import { Roles } from '../auth/decorators/roles.decorator.js';
import { UserRole } from '../users/entities/user.entity.js';
import { ProductLocale } from './entities/product-translation.entity.js';

@Controller('products')
export class ProductsController {
  constructor(
    private readonly productsService: ProductsService,
  ) {}

  // PUBLIC

  @Get()
  findAll(
    @Query('locale') locale: ProductLocale = ProductLocale.VI,
  ) {
    return this.productsService.findAll(locale);
  }

  @Get('featured')
  findFeatured(
    @Query('locale') locale: ProductLocale = ProductLocale.VI,
  ) {
    return this.productsService.findFeatured(locale);
  }

  @Get('slug/:slug')
  findBySlug(
    @Param('slug') slug: string,
    @Query('locale') locale: ProductLocale = ProductLocale.VI,
  ) {
    return this.productsService.findBySlug(slug, locale);
  }

  @Post(':id/view')
  incrementView(@Param('id') id: string) {
    return this.productsService.incrementView(id);
  }

  @Post(':id/click')
  incrementClick(@Param('id') id: string) {
    return this.productsService.incrementClick(id);
  }

  @Post(':id/like')
  incrementLike(@Param('id') id: string) {
    return this.productsService.incrementLike(id);
  }

  // ADMIN

  @Get('admin/all')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(
    UserRole.ADMIN,
    UserRole.SUPER_ADMIN,
    UserRole.EDITOR,
  )
  findAdminAll() {
    return this.productsService.findAdminAll();
  }

  @Get('admin/:id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(
    UserRole.ADMIN,
    UserRole.SUPER_ADMIN,
    UserRole.EDITOR,
  )
  findAdminById(@Param('id') id: string) {
    return this.productsService.findAdminById(id);
  }

  @Post('admin/:id/translations')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(
    UserRole.ADMIN,
    UserRole.SUPER_ADMIN,
    UserRole.EDITOR,
  )
  addTranslation(
    @Param('id') id: string,
    @Body() dto: AddProductTranslationDto,
  ) {
    return this.productsService.addTranslation(id, dto);
  }
  @Post()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(
    UserRole.ADMIN,
    UserRole.SUPER_ADMIN,
    UserRole.EDITOR,
  )
  create(@Body() dto: CreateProductDto) {
    return this.productsService.create(dto);
  }

  @Patch(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(
    UserRole.ADMIN,
    UserRole.SUPER_ADMIN,
    UserRole.EDITOR,
  )
  update(
    @Param('id') id: string,
    @Body() dto: UpdateProductDto,
  ) {
    return this.productsService.update(id, dto);
  }

  @Delete(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(
    UserRole.ADMIN,
    UserRole.SUPER_ADMIN,
  )
  remove(@Param('id') id: string) {
    return this.productsService.remove(id);
  }
}
