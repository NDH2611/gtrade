
import { Test } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { ProductsService } from './products.service.js';
import { Product, ProductStatus } from './entities/product.entity.js';
import {
  ProductLocale,
  ProductTranslation,
} from './entities/product-translation.entity.js';

describe('ProductsService business rules', () => {
  let service: ProductsService;

  const products = {
    find: vi.fn(),
    findOne: vi.fn(),
    increment: vi.fn(),
    remove: vi.fn(),
  };

  const translations = {
    find: vi.fn(),
    findOne: vi.fn(),
  };

  const manager = {
    create: vi.fn(),
    save: vi.fn(),
    findOne: vi.fn(),
  };

  const dataSource = {
    transaction: vi.fn(),
  };

  beforeEach(async () => {
    vi.resetAllMocks();

    manager.create.mockImplementation((_entity, data) => ({ ...data }));
    manager.save.mockImplementation(async (data) => data);
    dataSource.transaction.mockImplementation(async (callback) =>
      callback(manager),
    );

    const module = await Test.createTestingModule({
      providers: [
        ProductsService,
        { provide: getRepositoryToken(Product), useValue: products },
        {
          provide: getRepositoryToken(ProductTranslation),
          useValue: translations,
        },
        { provide: DataSource, useValue: dataSource },
      ],
    }).compile();

    service = module.get(ProductsService);
  });

  it('lists only published products in requested locale', async () => {
    translations.find.mockResolvedValue([]);

    await service.findAll(ProductLocale.EN);

    expect(translations.find).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          locale: ProductLocale.EN,
          product: { status: ProductStatus.PUBLISHED },
        },
      }),
    );
  });

  it('lists at most six featured published products', async () => {
    translations.find.mockResolvedValue([]);

    await service.findFeatured(ProductLocale.VI);

    expect(translations.find).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          locale: ProductLocale.VI,
          product: {
            status: ProductStatus.PUBLISHED,
            featured: true,
          },
        },
        take: 6,
      }),
    );
  });

  it('does not expose draft products by slug', async () => {
    translations.findOne.mockResolvedValue(null);

    await expect(
      service.findBySlug('draft-product', ProductLocale.EN),
    ).rejects.toMatchObject({ status: 404 });

    expect(translations.findOne).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          slug: 'draft-product',
          locale: ProductLocale.EN,
          product: { status: ProductStatus.PUBLISHED },
        },
      }),
    );
  });

  it.each([
    ['incrementView', 'viewCount'],
    ['incrementClick', 'clickCount'],
    ['incrementLike', 'likeCount'],
  ] as const)(
    '%s only increments published products',
    async (method, field) => {
      products.increment.mockResolvedValue({ affected: 1 });
      products.findOne.mockResolvedValue({ likeCount: 3 });

      await service[method]('product-id');

      expect(products.increment).toHaveBeenCalledWith(
        { id: 'product-id', status: ProductStatus.PUBLISHED },
        field,
        1,
      );
    },
  );

  it.each([
    'incrementView',
    'incrementClick',
    'incrementLike',
  ] as const)(
    '%s rejects unpublished or missing products',
    async (method) => {
      products.increment.mockResolvedValue({ affected: 0 });

      await expect(service[method]('draft-id'))
        .rejects.toMatchObject({ status: 404 });
    },
  );

  it('requires locale when updating translation fields', async () => {
    manager.findOne.mockResolvedValue({
      id: 'product-id',
      status: ProductStatus.DRAFT,
    });

    await expect(
      service.update('product-id', { name: 'New name' }),
    ).rejects.toMatchObject({ status: 400 });
  });

  it('rejects missing translation in requested locale', async () => {
    manager.findOne
      .mockResolvedValueOnce({ id: 'product-id' })
      .mockResolvedValueOnce(null);

    await expect(
      service.update('product-id', {
        locale: ProductLocale.EN,
        name: 'Updated',
      }),
    ).rejects.toMatchObject({ status: 404 });
  });

  it('updates only the selected translation', async () => {
    const product = { id: 'product-id', status: ProductStatus.DRAFT };
    const translation = {
      productId: 'product-id',
      locale: ProductLocale.EN,
      name: 'Old',
    };

    manager.findOne
      .mockResolvedValueOnce(product)
      .mockResolvedValueOnce(translation);

    products.findOne.mockResolvedValue(product);
    translations.find.mockResolvedValue([translation]);

    await service.update('product-id', {
      locale: ProductLocale.EN,
      name: 'New',
    });

    expect(manager.findOne).toHaveBeenNthCalledWith(
      2,
      ProductTranslation,
      {
        where: {
          productId: 'product-id',
          locale: ProductLocale.EN,
        },
      },
    );

    expect(translation.name).toBe('New');
  });

  it('propagates transaction errors during update', async () => {
    const error = new Error('Database write failed');

    manager.findOne.mockResolvedValue({
      id: 'product-id',
      status: ProductStatus.DRAFT,
    });
    manager.save.mockRejectedValue(error);

    await expect(
      service.update('product-id', {
        status: ProductStatus.PUBLISHED,
      }),
    ).rejects.toBe(error);
  });
});
