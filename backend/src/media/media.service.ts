
import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';

import { randomUUID } from 'node:crypto';
import { mkdir, unlink, writeFile } from 'node:fs/promises';
import { basename, join } from 'node:path';
import sharp from 'sharp';
import { DataSource } from 'typeorm';

import { Media } from './entities/media.entity.js';
import { MediaRepository } from './media.repository.js';

import { Product } from '../products/entities/product.entity.js';
import { News } from '../news/entities/news.entity.js';

const IMAGE_FORMATS = {
  jpeg: { mimeType: 'image/jpeg', extension: 'jpg' },
  png: { mimeType: 'image/png', extension: 'png' },
  webp: { mimeType: 'image/webp', extension: 'webp' },
} as const;

const MAX_IMAGE_SIZE = 5 * 1024 * 1024;
const MAX_PIXELS = 25_000_000;

export function validateProcessedImageSize(size: number): void {
  if (!Number.isSafeInteger(size) || size <= 0 || size > MAX_IMAGE_SIZE) {
    throw new BadRequestException('Processed image exceeds 5 MB limit');
  }
}

@Injectable()
export class MediaService {
  constructor(
    private readonly mediaRepository: MediaRepository,
    private readonly dataSource: DataSource,
  ) {}

  async upload(
    file: Express.Multer.File,
    uploadedById: string,
  ): Promise<Media> {
    if (
      !file?.buffer ||
      file.buffer.length === 0 ||
      file.buffer.length > MAX_IMAGE_SIZE
    ) {
      throw new BadRequestException('Invalid image size');
    }

    let imageBuffer: Buffer;
    let width: number;
    let height: number;
    let mimeType: string;
    let extension: string;

    try {
      const image = sharp(file.buffer, {
        limitInputPixels: MAX_PIXELS,
        failOn: 'error',
        animated: false,
      });

      const metadata = await image.metadata();

      const format =
        IMAGE_FORMATS[metadata.format as keyof typeof IMAGE_FORMATS];

      if (!format || format.mimeType !== file.mimetype) {
        throw new BadRequestException('Unsupported image format');
      }

      if (
        !metadata.width ||
        !metadata.height ||
        metadata.width * metadata.height > MAX_PIXELS
      ) {
        throw new BadRequestException('Invalid image dimensions');
      }

      mimeType = format.mimeType;
      extension = format.extension;

      imageBuffer = await image
        .rotate()
        .toFormat(metadata.format as 'jpeg' | 'png' | 'webp')
        .toBuffer();

      validateProcessedImageSize(imageBuffer.length);

      // Read dimensions from the final image, after EXIF rotation.
      const outputMetadata = await sharp(imageBuffer).metadata();

      if (!outputMetadata.width || !outputMetadata.height) {
        throw new BadRequestException('Invalid processed image dimensions');
      }

      width = outputMetadata.width;
      height = outputMetadata.height;

      if (width * height > MAX_PIXELS) {
        throw new BadRequestException('Invalid processed image dimensions');
      }
    } catch (error) {
      if (error instanceof BadRequestException) {
        throw error;
      }

      throw new BadRequestException('Invalid image content');
    }

    const filename = `${randomUUID()}.${extension}`;
    const uploadDir = join(process.cwd(), 'uploads');
    const filePath = join(uploadDir, filename);

    await mkdir(uploadDir, { recursive: true });
    await writeFile(filePath, imageBuffer, { flag: 'wx' });

    try {
      const media = this.mediaRepository.create({
        url: `/uploads/${filename}`,
        filename,
        type: 'image',
        mimeType,
        size: imageBuffer.length,
        width,
        height,
        alt: null,
        uploadedById,
      });

      return await this.mediaRepository.save(media);
    } catch (error) {
      await unlink(filePath).catch(() => undefined);
      throw error;
    }
  }

  async findById(id: string): Promise<Media> {
    const media = await this.mediaRepository.findById(id);

    if (!media) {
      throw new NotFoundException('Media not found');
    }

    return media;
  }

  async findAll(): Promise<Media[]> {
    return this.mediaRepository.findAll();
  }

  async delete(id: string): Promise<{ message: string }> {
    const media = await this.findById(id);

    const [productCount, newsCount] = await Promise.all([
      this.dataSource.getRepository(Product).count({
        where: { coverMediaId: id },
      }),
      this.dataSource.getRepository(News).count({
        where: { coverMediaId: id },
      }),
    ]);

    if (productCount > 0 || newsCount > 0) {
      throw new ConflictException(
        'Cannot delete media because it is being used by products or news',
      );
    }

    if (basename(media.filename) !== media.filename) {
      throw new BadRequestException('Invalid media filename');
    }

    const filePath = join(process.cwd(), 'uploads', media.filename);

    await this.mediaRepository.delete(id);

    try {
      await unlink(filePath);
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== 'ENOENT') {
        console.error('Failed to delete media file:', filePath, error);
      }
    }

    return {
      message: 'Media deleted successfully',
    };
  }
}
