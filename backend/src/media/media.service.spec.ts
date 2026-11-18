
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  BadRequestException,
  ConflictException,
  NotFoundException,
} from '@nestjs/common';
import { mkdtemp, readFile, readdir, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import sharp from 'sharp';

import {
  MediaService,
  validateProcessedImageSize,
} from './media.service.js';
import type { MediaRepository } from './media.repository.js';
import type { DataSource } from 'typeorm';
import type { Media } from './entities/media.entity.js';


describe('Processed image size validation', () => {
  it('accepts an image at the 5 MB limit', () => {
    expect(() =>
      validateProcessedImageSize(5 * 1024 * 1024),
    ).not.toThrow();
  });

  it('rejects an image exceeding 5 MB', () => {
    expect(() =>
      validateProcessedImageSize(5 * 1024 * 1024 + 1),
    ).toThrow(BadRequestException);
  });
});


describe('MediaService', () => {
  let service: MediaService;
  let tempDir: string;
  let originalCwd: string;

  const uploadedById = '11111111-1111-4111-8111-111111111111';

  const repository = {
    create: vi.fn(),
    save: vi.fn(),
    findById: vi.fn(),
    findAll: vi.fn(),
    delete: vi.fn(),
  };

  const productCount = vi.fn();
  const newsCount = vi.fn();

  const dataSource = {
    getRepository: vi.fn(),
  };

  const makeFile = (
    buffer: Buffer,
    mimetype: string,
  ): Express.Multer.File =>
    ({
      buffer,
      mimetype,
      originalname: 'test-image',
      fieldname: 'file',
      encoding: '7bit',
      size: buffer?.length ?? 0,
    }) as Express.Multer.File;

  const makeImage = async (
    format: 'jpeg' | 'png' | 'webp',
  ): Promise<Buffer> =>
    sharp({
      create: {
        width: 12,
        height: 8,
        channels: 3,
        background: '#ffffff',
      },
    })
      .toFormat(format)
      .toBuffer();

  beforeEach(async () => {
    vi.clearAllMocks();

    originalCwd = process.cwd();
    tempDir = await mkdtemp(join(tmpdir(), 'mila-media-test-'));
    process.chdir(tempDir);

    repository.create.mockImplementation((data) => data);
    repository.save.mockImplementation(async (media) => media);
    repository.findById.mockResolvedValue(null);
    repository.findAll.mockResolvedValue([]);
    repository.delete.mockResolvedValue(undefined);

    productCount.mockResolvedValue(0);
    newsCount.mockResolvedValue(0);

    dataSource.getRepository.mockImplementation((entity) => {
      if (entity.name === 'Product') {
        return { count: productCount };
      }

      if (entity.name === 'News') {
        return { count: newsCount };
      }

      throw new Error('Unexpected entity');
    });

    service = new MediaService(
      repository as unknown as MediaRepository,
      dataSource as unknown as DataSource,
    );
  });

  afterEach(async () => {
    process.chdir(originalCwd);
    await rm(tempDir, { recursive: true, force: true });
  });

  describe('upload', () => {
    it('stores correct dimensions after EXIF rotation', async () => {
    const image = await sharp({
        create: {
        width: 40,
        height: 20,
        channels: 3,
        background: '#ffffff',
        },
    })
        .jpeg()
        .withMetadata({ orientation: 6 })
        .toBuffer();

    const result = await service.upload(
        makeFile(image, 'image/jpeg'),
        uploadedById,
    );

    expect(result.width).toBe(20);
    expect(result.height).toBe(40);

    const stored = await readFile(
        join(tempDir, 'uploads', result.filename),
    );

    const metadata = await sharp(stored).metadata();

    expect(metadata.width).toBe(20);
    expect(metadata.height).toBe(40);
    });


    it.each([
      ['jpeg', 'image/jpeg', '.jpg'],
      ['png', 'image/png', '.png'],
      ['webp', 'image/webp', '.webp'],
    ] as const)(
      'uploads valid %s images',
      async (format, mimetype, extension) => {
        const buffer = await makeImage(format);

        const result = await service.upload(
          makeFile(buffer, mimetype),
          uploadedById,
        );

        expect(result.filename).toMatch(
          new RegExp(`\\${extension}$`),
        );
        expect(result.mimeType).toBe(mimetype);
        expect(result.width).toBe(12);
        expect(result.height).toBe(8);
        expect(result.uploadedById).toBe(uploadedById);

        const stored = await readFile(
          join(tempDir, 'uploads', result.filename),
        );

        const metadata = await sharp(stored).metadata();

        expect(metadata.format).toBe(format);
        expect(result.size).toBe(stored.length);
        expect(result.url).toBe(`/uploads/${result.filename}`);
        expect(repository.save).toHaveBeenCalledOnce();
      },
    );

    it('rejects fake JPEG content', async () => {
      await expect(
        service.upload(
          makeFile(Buffer.from('not a real image'), 'image/jpeg'),
          uploadedById,
        ),
      ).rejects.toBeInstanceOf(BadRequestException);

      expect(repository.save).not.toHaveBeenCalled();
    });

    it('rejects mismatched MIME type', async () => {
      const png = await makeImage('png');

      await expect(
        service.upload(
          makeFile(png, 'image/jpeg'),
          uploadedById,
        ),
      ).rejects.toBeInstanceOf(BadRequestException);

      expect(repository.save).not.toHaveBeenCalled();
    });

    it('rejects files larger than 5 MB', async () => {
      const oversized = Buffer.alloc(5 * 1024 * 1024 + 1);

      await expect(
        service.upload(
          makeFile(oversized, 'image/png'),
          uploadedById,
        ),
      ).rejects.toBeInstanceOf(BadRequestException);
    });

    it('rejects images exceeding pixel limit', async () => {
      const image = await sharp({
        create: {
          width: 5001,
          height: 5000,
          channels: 3,
          background: '#ffffff',
        },
      })
        .png()
        .toBuffer();

      await expect(
        service.upload(
          makeFile(image, 'image/png'),
          uploadedById,
        ),
      ).rejects.toBeInstanceOf(BadRequestException);
    });

    it('removes the file if database save fails', async () => {
      const image = await makeImage('jpeg');

      repository.save.mockRejectedValueOnce(
        new Error('Database unavailable'),
      );

      await expect(
        service.upload(
          makeFile(image, 'image/jpeg'),
          uploadedById,
        ),
      ).rejects.toThrow('Database unavailable');

      const files = await readdir(join(tempDir, 'uploads'));

      expect(files).toHaveLength(0);
    });

    it('rejects missing image buffer', async () => {
      await expect(
        service.upload(
          makeFile(undefined as unknown as Buffer, 'image/png'),
          uploadedById,
        ),
      ).rejects.toBeInstanceOf(BadRequestException);
    });
  });

  describe('findById', () => {
    it('returns media when found', async () => {
      const media = {
        id: 'media-id',
        filename: 'image.jpg',
      } as Media;

      repository.findById.mockResolvedValueOnce(media);

      await expect(service.findById(media.id)).resolves.toBe(media);
    });

    it('throws 404 when media does not exist', async () => {
      await expect(
        service.findById('missing-id'),
      ).rejects.toBeInstanceOf(NotFoundException);
    });
  });

  describe('findAll', () => {
    it('returns media list', async () => {
      const items = [{ id: 'media-id' }];
      repository.findAll.mockResolvedValueOnce(items);

      await expect(service.findAll()).resolves.toEqual(items);
    });
  });

  describe('delete', () => {
    const media = {
      id: 'media-id',
      filename: 'image.jpg',
    } as Media;

    it('rejects deleting media used by a product', async () => {
      repository.findById.mockResolvedValueOnce(media);
      productCount.mockResolvedValueOnce(1);

      await expect(
        service.delete(media.id),
      ).rejects.toBeInstanceOf(ConflictException);

      expect(repository.delete).not.toHaveBeenCalled();
    });

    it('rejects deleting media used by news', async () => {
      repository.findById.mockResolvedValueOnce(media);
      newsCount.mockResolvedValueOnce(1);

      await expect(
        service.delete(media.id),
      ).rejects.toBeInstanceOf(ConflictException);

      expect(repository.delete).not.toHaveBeenCalled();
    });

    it('rejects unsafe filenames', async () => {
      repository.findById.mockResolvedValueOnce({
        ...media,
        filename: '../unsafe.jpg',
      });

      await expect(
        service.delete(media.id),
      ).rejects.toBeInstanceOf(BadRequestException);
    });

    it('deletes unused media', async () => {
      const image = await makeImage('jpeg');
      const uploaded = await service.upload(
        makeFile(image, 'image/jpeg'),
        uploadedById,
      );

      repository.findById.mockResolvedValueOnce(uploaded);

      await expect(service.delete(uploaded.id)).resolves.toEqual({
        message: 'Media deleted successfully',
      });

      expect(repository.delete).toHaveBeenCalledOnce();

      const files = await readdir(join(tempDir, 'uploads'));
      expect(files).toHaveLength(0);
    });
  });
});
