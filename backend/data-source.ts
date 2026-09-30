import 'dotenv/config';

import { DataSource } from 'typeorm';

import { Media } from './src/media/entities/media.entity.js';
import { User } from './src/users/entities/user.entity.js';

export default new DataSource({
  type: 'postgres',
  url: process.env.DATABASE_URL,

  entities: [
    User,
    Media,
  ],

  migrations: ['migrations/*.ts'],

  synchronize: false,
});