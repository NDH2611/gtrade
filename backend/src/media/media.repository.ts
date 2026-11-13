import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { Media } from './entities/media.entity.js';

@Injectable()
export class MediaRepository {
  constructor(
    @InjectRepository(Media)
    private readonly repository: Repository<Media>,
  ) {}

  create(data: Partial<Media>): Media {
    return this.repository.create(data);
  }

  save(media: Media): Promise<Media> {
    return this.repository.save(media);
  }

  
  findById(id: string): Promise<Media | null> {
    return this.repository
      .createQueryBuilder('media')
      .leftJoin('media.uploadedBy', 'uploadedBy')
      .addSelect([
        'uploadedBy.id',
        'uploadedBy.email',
        'uploadedBy.role',
      ])
      .where('media.id = :id', { id })
      .getOne();
  }

  findAll(): Promise<Media[]> {
    return this.repository
      .createQueryBuilder('media')
      .leftJoin('media.uploadedBy', 'uploadedBy')
      .addSelect([
        'uploadedBy.id',
        'uploadedBy.email',
        'uploadedBy.role',
      ])
      .orderBy('media.createdAt', 'DESC')
      .getMany();
  }


  delete(id: string): Promise<void> {
    return this.repository.delete(id).then(() => undefined);
  }
}