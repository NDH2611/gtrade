
import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ThrottlerModule } from '@nestjs/throttler';

import { HealthModule } from './health/health.module.js';
import { UsersModule } from './users/users.module.js';
import { MediaModule } from './media/media.module.js';
import { ProductsModule } from './products/products.module.js';
import { NewsModule } from './news/news.module.js';
import { LeadsModule } from './leads/leads.module.js';
import { AuthModule } from './auth/auth.module.js';
import { SiteContentModule } from './site-content/site-content.module.js';

function validateEnvironment(config: Record<string, unknown>) {
  const required = ['DATABASE_URL', 'JWT_SECRET'];

  if (config.NODE_ENV === 'production') {
    required.push('FRONTEND_URLS');
  }

  for (const key of required) {
    if (
      typeof config[key] !== 'string' ||
      !config[key].trim()
    ) {
      throw new Error(`Missing required environment variable: ${key}`);
    }
  }

  if (
    config.NODE_ENV &&
    !['development', 'test', 'production'].includes(
      String(config.NODE_ENV),
    )
  ) {
    throw new Error('Invalid NODE_ENV');
  }

  if (
    config.PORT !== undefined &&
    (
      !/^\d+$/.test(String(config.PORT)) ||
      Number(config.PORT) < 1 ||
      Number(config.PORT) > 65535
    )
  ) {
    throw new Error('Invalid PORT');
  }

  return config;
}

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      validate: validateEnvironment,
    }),

    TypeOrmModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => ({
        type: 'postgres',
        url: configService.getOrThrow<string>('DATABASE_URL'),
        autoLoadEntities: true,
        synchronize: false,
      }),
    }),

    ThrottlerModule.forRoot([
      {
        ttl: 60000,
        limit: 10,
      },
    ]),

    HealthModule,
    MediaModule,
    UsersModule,
    ProductsModule,
    NewsModule,
    LeadsModule,
    AuthModule,
    SiteContentModule,
  ],
})
export class AppModule {}
