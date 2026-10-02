import {
  Injectable,
  NotFoundException,
} from '@nestjs/common';

import { Media } from './entities/media.entity.js';
import { MediaRepository } from './media.repository.js';

@Injectable()
export class MediaService {
  constructor(
    private readonly mediaRepository: MediaRepository,
  ) {}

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
}