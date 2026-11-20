
import 'dotenv/config';

import { DataSource } from 'typeorm';

import { Media } from './src/media/entities/media.entity.js';
import { User } from './src/users/entities/user.entity.js';
import { Product } from './src/products/entities/product.entity.js';
import { ProductTranslation } from './src/products/entities/product-translation.entity.js';
import { News } from './src/news/entities/news.entity.js';
import { NewsTranslation } from './src/news/entities/news-translation.entity.js';
import { Lead } from './src/leads/entities/lead.entity.js';
import { SiteContent } from './src/site-content/entities/site-content.entity.js';

export default new DataSource({
  type: 'postgres',
  url: process.env.DATABASE_URL,

  entities: [
    User,
    Media,
    Product,
    ProductTranslation,
    News,
    NewsTranslation,
    Lead,
    SiteContent,
  ],

  migrations: ['src/migrations/*.ts'],

  synchronize: false,
});
