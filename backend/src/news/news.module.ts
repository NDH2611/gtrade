import { NewsTranslationsController } from './news-translations.controller.js';
import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { NewsController } from './news.controller.js';
import { NewsService } from './news.service.js';
import { News } from './entities/news.entity.js';
import { NewsTranslation } from './entities/news-translation.entity.js';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      News,
      NewsTranslation,
    ]),
  ],
  controllers: [NewsController, NewsTranslationsController],
  providers: [NewsService],
  exports: [NewsService],
})
export class NewsModule {}
