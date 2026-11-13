
import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ConflictException,
} from '@nestjs/common';

import { unlink } from 'node:fs/promises';
import { basename, join } from 'node:path';
import { DataSource } from 'typeorm';

import { Media } from './entities/media.entity.js';
import { MediaRepository } from './media.repository.js';

import { Product } from '../products/entities/product.entity.js';
import { News } from '../news/entities/news.entity.js';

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

    try {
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

    try {
      await unlink(filePath);
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== 'ENOENT') {
        throw error;
      }
    }

    await this.mediaRepository.delete(id);

    return {
      message: 'Media deleted successfully',
    };
  }
}
