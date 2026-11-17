
import { Test } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { NewsService } from './news.service.js';
import { News, NewsStatus } from './entities/news.entity.js';
import {
  NewsLocale,
  NewsTranslation,
} from './entities/news-translation.entity.js';

describe('NewsService business rules', () => {
  let service: NewsService;

  const news = {
    find: vi.fn(),
    findOne: vi.fn(),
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
    manager.save.mockImplementation(async (_entity, data) => data);
    dataSource.transaction.mockImplementation(async (callback) =>
      callback(manager),
    );

    const module = await Test.createTestingModule({
      providers: [
        NewsService,
        { provide: getRepositoryToken(News), useValue: news },
        {
          provide: getRepositoryToken(NewsTranslation),
          useValue: translations,
        },
        { provide: DataSource, useValue: dataSource },
      ],
    }).compile();

    service = module.get(NewsService);
  });

  it('lists only published news in requested locale', async () => {
    translations.find.mockResolvedValue([]);

    await service.findAll(NewsLocale.EN);

    expect(translations.find).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          locale: NewsLocale.EN,
          news: { status: NewsStatus.PUBLISHED },
        },
      }),
    );
  });

  it('limits featured published news to six', async () => {
    translations.find.mockResolvedValue([]);

    await service.findFeatured(NewsLocale.VI);

    expect(translations.find).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          locale: NewsLocale.VI,
          news: {
            status: NewsStatus.PUBLISHED,
            featured: true,
          },
        },
        take: 6,
      }),
    );
  });

  it('rejects unpublished or missing news by slug', async () => {
    translations.findOne.mockResolvedValue(null);

    await expect(
      service.findBySlug('draft-news', NewsLocale.EN),
    ).rejects.toMatchObject({ status: 404 });

    expect(translations.findOne).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          slug: 'draft-news',
          locale: NewsLocale.EN,
          news: { status: NewsStatus.PUBLISHED },
        },
      }),
    );
  });

  it('requires translations when creating news', async () => {
    await expect(
      service.create({ translations: [] } as any),
    ).rejects.toMatchObject({ status: 400 });

    expect(dataSource.transaction).not.toHaveBeenCalled();
  });

  it('requires locale when updating translation content', async () => {
    manager.findOne.mockResolvedValue({ id: 'news-id' });

    await expect(
      service.update('news-id', { title: 'New title' }),
    ).rejects.toMatchObject({ status: 400 });
  });

  it('rejects a missing translation', async () => {
    manager.findOne
      .mockResolvedValueOnce({ id: 'news-id' })
      .mockResolvedValueOnce(null);

    await expect(
      service.update('news-id', {
        locale: NewsLocale.EN,
        title: 'Updated title',
      }),
    ).rejects.toMatchObject({ status: 404 });
  });

  it('updates only the selected locale', async () => {
    const record = { id: 'news-id', status: NewsStatus.DRAFT };
    const translation = {
      newsId: 'news-id',
      locale: NewsLocale.EN,
      title: 'Old title',
    };

    manager.findOne
      .mockResolvedValueOnce(record)
      .mockResolvedValueOnce(translation);

    news.findOne.mockResolvedValue(record);
    translations.find.mockResolvedValue([translation]);

    await service.update('news-id', {
      locale: NewsLocale.EN,
      title: 'New title',
    });

    expect(manager.findOne).toHaveBeenNthCalledWith(
      2,
      NewsTranslation,
      {
        where: {
          newsId: 'news-id',
          locale: NewsLocale.EN,
        },
      },
    );

    expect(translation.title).toBe('New title');
  });

  it('propagates transaction errors', async () => {
    const error = new Error('Database write failed');

    manager.findOne.mockResolvedValue({
      id: 'news-id',
      status: NewsStatus.DRAFT,
    });
    manager.save.mockRejectedValue(error);

    await expect(
      service.update('news-id', {
        status: NewsStatus.PUBLISHED,
      }),
    ).rejects.toBe(error);
  });

  it('rejects deleting missing news', async () => {
    news.findOne.mockResolvedValue(null);

    await expect(service.remove('missing-id'))
      .rejects.toMatchObject({ status: 404 });
  });
});
