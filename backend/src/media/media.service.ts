
import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';

import { readFile, unlink } from 'node:fs/promises';
import { basename, join } from 'node:path';
import { DataSource } from 'typeorm';

import { Media } from './entities/media.entity.js';
import { MediaRepository } from './media.repository.js';

import { Product } from '../products/entities/product.entity.js';
import { News } from '../news/entities/news.entity.js';

const IMAGE_SIGNATURES: Record<string, (data: Buffer) => boolean> = {
  'image/jpeg': (data) =>
    data.length >= 3 &&
    data[0] === 0xff &&
    data[1] === 0xd8 &&
    data[2] === 0xff,

  'image/png': (data) =>
    data.length >= 8 &&
    data.subarray(0, 8).equals(
      Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    ),

  'image/webp': (data) =>
    data.length >= 12 &&
    data.toString('ascii', 0, 4) === 'RIFF' &&
    data.toString('ascii', 8, 12) === 'WEBP',
};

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
    try {
      const data = await readFile(file.path);
      const isValidImage = IMAGE_SIGNATURES[file.mimetype]?.(data);

      if (!isValidImage) {
        throw new BadRequestException(
          'Invalid image content',
        );
      }

      const media = this.mediaRepository.create({
        url: `/uploads/${file.filename}`,
        filename: file.filename,
        type: 'image',
        mimeType: file.mimetype,
        size: file.size,
        width: null,
        height: null,
        alt: null,
        uploadedById,
      });

      return await this.mediaRepository.save(media);
    } catch (error) {
      await unlink(file.path).catch(() => undefined);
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

    const filePath = join(
      process.cwd(),
      'uploads',
      media.filename,
    );

    await this.mediaRepository.delete(id);

    try {
      await unlink(filePath);
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== 'ENOENT') {
        // File cleanup failed; log for operational recovery.
        console.error(
          'Failed to delete media file:',
          filePath,
          error,
        );
      }
    }

    return {
      message: 'Media deleted successfully',
    };
  }
}
