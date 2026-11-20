import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';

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
import { AddProductTranslationDto } from './dto/add-product-translation.dto.js';

@Injectable()
export class ProductsService {
  constructor(
    @InjectRepository(Product)
    private readonly productsRepository: Repository<Product>,

    @InjectRepository(ProductTranslation)
    private readonly translationsRepository: Repository<ProductTranslation>,

    private readonly dataSource: DataSource,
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

  async addTranslation(
    id: string,
    dto: AddProductTranslationDto,
  ) {
    await this.dataSource.transaction(async (manager) => {
      const product = await manager.findOne(Product, {
        where: { id },
      });

      if (!product) {
        throw new NotFoundException('PRODUCT_NOT_FOUND');
      }

      const existing = await manager.findOne(
        ProductTranslation,
        {
          where: {
            productId: id,
            locale: dto.locale,
          },
        },
      );

      if (existing) {
        throw new ConflictException(
          'PRODUCT_TRANSLATION_ALREADY_EXISTS',
        );
      }

      const translation = manager.create(
        ProductTranslation,
        {
          productId: id,
          locale: dto.locale,
          name: dto.name,
          slug: dto.slug,
          shortDescription: dto.shortDescription,
          description: dto.description,
          specifications: dto.specifications ?? {},
          applications: dto.applications ?? [],
          features: dto.features ?? [],
          seoTitle: dto.seoTitle ?? null,
          seoDescription: dto.seoDescription ?? null,
        },
      );

      await manager.save(translation);
    });

    return this.findAdminById(id);
  }
  async create(dto: CreateProductDto) {
    const productId = await this.dataSource.transaction(
      async (manager) => {
        const product = manager.create(Product, {
          coverMediaId: dto.coverMediaId ?? null,
          status: dto.status ?? ProductStatus.DRAFT,
          featured: dto.featured ?? false,
          sortOrder: dto.sortOrder ?? 0,
        });

        const savedProduct = await manager.save(product);

        const translations = dto.translations.map((item) =>
          manager.create(ProductTranslation, {
            productId: savedProduct.id,
            locale: item.locale,
            name: item.name,
            slug: item.slug,
            shortDescription: item.shortDescription,
            description: item.description,
            specifications: item.specifications ?? {},
            applications: item.applications ?? [],
            features: item.features ?? [],
            seoTitle: item.seoTitle ?? null,
            seoDescription: item.seoDescription ?? null,
          }),
        );

        await manager.save(translations);

        return savedProduct.id;
      },
    );

    return this.findAdminById(productId);
  }

  async update(id: string, dto: UpdateProductDto) {
    await this.dataSource.transaction(async (manager) => {
      const product = await manager.findOne(Product, {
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

      if (dto.locale !== undefined) {
        const translation = await manager.findOne(
          ProductTranslation,
          {
            where: {
              productId: id,
              locale: dto.locale,
            },
          },
        );

        if (!translation) {
          throw new NotFoundException(
            'PRODUCT_TRANSLATION_NOT_FOUND',
          );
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

        await manager.save(translation);
      } else {
        const hasTranslationFields = [
          dto.name,
          dto.slug,
          dto.shortDescription,
          dto.description,
          dto.specifications,
          dto.applications,
          dto.features,
          dto.seoTitle,
          dto.seoDescription,
        ].some((value) => value !== undefined);

        if (hasTranslationFields) {
          throw new BadRequestException(
            'locale is required when updating translation',
          );
        }
      }

      await manager.save(product);
    });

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
    const result = await this.productsRepository.increment(
      { id, status: ProductStatus.PUBLISHED },
      'viewCount',
      1,
    );

    if (!result.affected) {
      throw new NotFoundException('PRODUCT_NOT_FOUND');
    }

    return { message: 'View counted' };
  }

  async incrementClick(id: string) {
    const result = await this.productsRepository.increment(
      { id, status: ProductStatus.PUBLISHED },
      'clickCount',
      1,
    );

    if (!result.affected) {
      throw new NotFoundException('PRODUCT_NOT_FOUND');
    }

    return { message: 'Click counted' };
  }

  async incrementLike(id: string) {
    const result = await this.productsRepository.increment(
      { id, status: ProductStatus.PUBLISHED },
      'likeCount',
      1,
    );

    if (!result.affected) {
      throw new NotFoundException('PRODUCT_NOT_FOUND');
    }

    const product = await this.productsRepository.findOne({
      where: { id, status: ProductStatus.PUBLISHED },
    });

    return {
      likeCount: product?.likeCount ?? 0,
    };
  }
}
