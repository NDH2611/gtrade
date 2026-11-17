import 'dotenv/config';

import { DataSource } from 'typeorm';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { User } from './users/entities/user.entity.js';
import { Media } from './media/entities/media.entity.js';
import { Product, ProductStatus } from './products/entities/product.entity.js';
import { ProductLocale, ProductTranslation } from './products/entities/product-translation.entity.js';
import { News } from './news/entities/news.entity.js';
import { NewsLocale, NewsTranslation } from './news/entities/news-translation.entity.js';
import { Lead } from './leads/entities/lead.entity.js';
import { ProductsService } from './products/products.service.js';
import { NewsService } from './news/news.service.js';
import { LeadsService } from './leads/leads.service.js';
import { LeadsRepository } from './leads/leads.repository.js';

const enabled = process.env.RUN_DB_INTEGRATION === '1';

describe.runIf(enabled)('Service PostgreSQL integration', () => {
  let db: DataSource;
  let products: ProductsService;
  let news: NewsService;
  let leads: LeadsService;
  const createdProductIds: string[] = [];
  const createdNewsIds: string[] = [];
  const createdLeadIds: string[] = [];

  beforeAll(async () => {
    const url = process.env.TEST_DATABASE_URL;
    if (!url) throw new Error('TEST_DATABASE_URL is required');
    const target = new URL(url);
    if (decodeURIComponent(target.pathname.slice(1)) !== 'mila_global_test') {
      throw new Error('Refusing to use a non-test database');
    }

    db = new DataSource({
      type: 'postgres',
      url,
      entities: [User, Media, Product, ProductTranslation, News, NewsTranslation, Lead],
      synchronize: false,
      migrationsRun: false,
    });
    await db.initialize();
    const [{ name }] = await db.query('SELECT current_database() AS name');
    if (name !== 'mila_global_test') {
      await db.destroy();
      throw new Error('Connected to the wrong database');
    }

    products = new ProductsService(db.getRepository(Product), db.getRepository(ProductTranslation), db);
    news = new NewsService(db.getRepository(News), db.getRepository(NewsTranslation), db);
    leads = new LeadsService(new LeadsRepository(db.getRepository(Lead)), db.getRepository(Product));
  });

  afterAll(async () => {
    if (!db?.isInitialized) return;
    try {
      if (createdLeadIds.length) await db.getRepository(Lead).delete(createdLeadIds);
      if (createdNewsIds.length) await db.getRepository(News).delete(createdNewsIds);
      if (createdProductIds.length) await db.getRepository(Product).delete(createdProductIds);
    } finally {
      await db.destroy();
    }
  });

  it('rolls back Product creation when translations violate unique locale', async () => {
    const before = await db.getRepository(Product).count();
    const slug = `product-rollback-${crypto.randomUUID()}`;
    const translation = {
      locale: ProductLocale.EN,
      name: 'Rollback Product',
      slug,
      shortDescription: 'Short description',
      description: 'Full description',
    };

    await expect(products.create({
      translations: [translation, { ...translation, slug: `${slug}-other` }],
    } as Parameters<ProductsService['create']>[0])).rejects.toMatchObject({ code: '23505' });

    expect(await db.getRepository(Product).count()).toBe(before);
    expect(await db.getRepository(ProductTranslation).countBy({ slug })).toBe(0);
  });

  it('rolls back News creation when translations violate unique locale', async () => {
    const before = await db.getRepository(News).count();
    const slug = `news-rollback-${crypto.randomUUID()}`;
    const translation = {
      locale: NewsLocale.EN,
      title: 'Rollback News',
      slug,
      excerpt: 'Short excerpt',
      content: 'Full content',
    };

    await expect(
      news.create({
        translations: [
          translation,
          { ...translation, slug: `${slug}-other` },
        ],
      } as Parameters<NewsService['create']>[0]),
    ).rejects.toMatchObject({ code: '23505' });

    expect(await db.getRepository(News).count()).toBe(before);
    expect(
      await db.getRepository(NewsTranslation).countBy({ slug }),
    ).toBe(0);
  });

  it('accepts only published products for Leads', async () => {
    const productRepository = db.getRepository(Product);
    const leadRepository = db.getRepository(Lead);

    const product = await productRepository.save(
      productRepository.create({
        status: ProductStatus.DRAFT,
      }),
    );

    createdProductIds.push(product.id);

    const dto = {
      name: 'Integration Customer',
      email: `integration-${crypto.randomUUID()}@example.test`,
      message: 'Request quotation',
      productId: product.id,
    };

    await expect(
      leads.create(dto),
    ).rejects.toMatchObject({ status: 404 });

    product.status = ProductStatus.ARCHIVED;
    await productRepository.save(product);

    await expect(
      leads.create(dto),
    ).rejects.toMatchObject({ status: 404 });

    product.status = ProductStatus.PUBLISHED;
    await productRepository.save(product);

    const result = await leads.create(dto);

    expect(result.message).toBe(
      'Your request has been submitted successfully',
    );

    const saved = await leadRepository.findOne({
      where: { email: dto.email },
    });

    expect(saved).not.toBeNull();
    expect(saved?.productId).toBe(product.id);

    if (saved) createdLeadIds.push(saved.id);
  });
});
