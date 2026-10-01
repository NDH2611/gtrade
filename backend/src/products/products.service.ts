import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import {
  Product,
  ProductStatus,
} from './entities/product.entity.js';

import {
  ProductLocale,
  ProductTranslation,
} from './entities/product-translation.entity.js';

import { CreateProductDto } from './dto/create-product.dto.js';
import { UpdateProductDto } from './dto/update-product.dto.js';

@Injectable()
export class ProductsService {
  constructor(
    @InjectRepository(Product)
    private readonly productsRepository: Repository<Product>,

    @InjectRepository(ProductTranslation)
    private readonly translationsRepository: Repository<ProductTranslation>,
  ) {}

  async findAll(locale: ProductLocale = ProductLocale.VI) {
    return this.translationsRepository.find({
      where: {
        locale,
        product: {
          status: ProductStatus.PUBLISHED,
        },
      },
      relations: {
        product: {
          coverMedia: true,
        },
      },
      order: {
        product: {
          featured: 'DESC',
          sortOrder: 'ASC',
          createdAt: 'DESC',
        },
      },
    });
  }

  async findFeatured(locale: ProductLocale = ProductLocale.VI) {
    return this.translationsRepository.find({
      where: {
        locale,
        product: {
          status: ProductStatus.PUBLISHED,
          featured: true,
        },
      },
      relations: {
        product: {
          coverMedia: true,
        },
      },
      order: {
        product: {
          sortOrder: 'ASC',
          createdAt: 'DESC',
        },
      },
      take: 6,
    });
  }

  async findBySlug(
    slug: string,
    locale: ProductLocale = ProductLocale.VI,
  ) {
    const translation = await this.translationsRepository.findOne({
      where: {
        slug,
        locale,
        product: {
          status: ProductStatus.PUBLISHED,
        },
      },
      relations: {
        product: {
          coverMedia: true,
        },
      },
    });

    if (!translation) {
      throw new NotFoundException('PRODUCT_NOT_FOUND');
    }

    return translation;
  }

  async findAdminAll() {
    return this.productsRepository.find({
      relations: {
        coverMedia: true,
      },
      order: {
        createdAt: 'DESC',
      },
    });
  }

  async findAdminById(id: string) {
    const product = await this.productsRepository.findOne({
      where: { id },
      relations: {
        coverMedia: true,
      },
    });

    if (!product) {
      throw new NotFoundException('PRODUCT_NOT_FOUND');
    }

    const translations = await this.translationsRepository.find({
      where: { productId: id },
    });

    return {
      ...product,
      translations,
    };
  }

  async create(dto: CreateProductDto) {
    if (!dto.translations?.length) {
      throw new BadRequestException('At least one translation is required');
    }

    const product = this.productsRepository.create({
      coverMediaId: dto.coverMediaId ?? null,
      status: dto.status ?? ProductStatus.DRAFT,
      featured: dto.featured ?? false,
      sortOrder: dto.sortOrder ?? 0,
    });

    const savedProduct =
      await this.productsRepository.save(product);

    const translations = dto.translations.map((translation) =>
      this.translationsRepository.create({
        productId: savedProduct.id,
        locale: translation.locale,
        name: translation.name,
        slug: translation.slug,
        shortDescription: translation.shortDescription,
        description: translation.description,
        specifications: translation.specifications ?? {},
        applications: translation.applications ?? [],
        features: translation.features ?? [],
        seoTitle: translation.seoTitle ?? null,
        seoDescription: translation.seoDescription ?? null,
      }),
    );

    await this.translationsRepository.save(translations);

    return this.findAdminById(savedProduct.id);
  }

  async update(id: string, dto: UpdateProductDto) {
    const product = await this.productsRepository.findOne({
      where: { id },
    });

    if (!product) {
      throw new NotFoundException('PRODUCT_NOT_FOUND');
    }

    if (dto.coverMediaId !== undefined) {
      product.coverMediaId = dto.coverMediaId;
    }

    if (dto.status !== undefined) {
      product.status = dto.status;
    }

    if (dto.featured !== undefined) {
      product.featured = dto.featured;
    }

    if (dto.sortOrder !== undefined) {
      product.sortOrder = dto.sortOrder;
    }

    await this.productsRepository.save(product);

    if (dto.locale) {
      const translation = await this.translationsRepository.findOne({
        where: {
          productId: id,
          locale: dto.locale as ProductLocale,
        },
      });

      if (!translation) {
        throw new NotFoundException('PRODUCT_TRANSLATION_NOT_FOUND');
      }

      if (dto.name !== undefined) translation.name = dto.name;
      if (dto.slug !== undefined) translation.slug = dto.slug;
      if (dto.shortDescription !== undefined) {
        translation.shortDescription = dto.shortDescription;
      }
      if (dto.description !== undefined) {
        translation.description = dto.description;
      }
      if (dto.specifications !== undefined) {
        translation.specifications = dto.specifications;
      }
      if (dto.applications !== undefined) {
        translation.applications = dto.applications;
      }
      if (dto.features !== undefined) {
        translation.features = dto.features;
      }
      if (dto.seoTitle !== undefined) {
        translation.seoTitle = dto.seoTitle;
      }
      if (dto.seoDescription !== undefined) {
        translation.seoDescription = dto.seoDescription;
      }

      await this.translationsRepository.save(translation);
    }

    return this.findAdminById(id);
  }

  async remove(id: string) {
    const product = await this.productsRepository.findOne({
      where: { id },
    });

    if (!product) {
      throw new NotFoundException('PRODUCT_NOT_FOUND');
    }

    await this.productsRepository.remove(product);

    return {
      message: 'Product deleted successfully',
    };
  }

  async incrementView(id: string) {
    await this.productsRepository.increment(
      { id },
      'viewCount',
      1,
    );

    return {
      message: 'View counted',
    };
  }

  async incrementClick(id: string) {
    await this.productsRepository.increment(
      { id },
      'clickCount',
      1,
    );

    return {
      message: 'Click counted',
    };
  }

  async incrementLike(id: string) {
    await this.productsRepository.increment(
      { id },
      'likeCount',
      1,
    );

    const product = await this.productsRepository.findOne({
      where: { id },
    });

    return {
      likeCount: product?.likeCount ?? 0,
    };
  }
}