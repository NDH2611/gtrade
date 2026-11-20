
import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';

import {
  ForbiddenException,
  ValidationPipe,
} from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import type { Request, Response, NextFunction } from 'express';

import cookieParser from 'cookie-parser';
import helmet from 'helmet';

import { AppModule } from './app.module.js';

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(
    AppModule,
  );

  app.enableShutdownHooks();
  app.setGlobalPrefix('api/v1');

  const isProduction = process.env.NODE_ENV === 'production';
  const frontendUrls = process.env.FRONTEND_URLS;

  if (isProduction && !frontendUrls?.trim()) {
    throw new Error('FRONTEND_URLS is required in production');
  }

  const allowedOrigins = (
    frontendUrls ?? 'http://localhost:3000'
  )
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);

  if (allowedOrigins.length === 0) {
    throw new Error('FRONTEND_URLS must contain at least one origin');
  }

  app.use(
    helmet({
      crossOriginResourcePolicy: {
        policy: 'cross-origin',
      },
    }),
  );

  app.use(cookieParser());

  app.enableCors({
    origin: allowedOrigins,
    credentials: true,
  });

  const unsafeMethods = new Set([
    'POST',
    'PUT',
    'PATCH',
    'DELETE',
  ]);

  app.use(
    (req: Request, _res: Response, next: NextFunction) => {
      if (
        !unsafeMethods.has(req.method) ||
        !req.cookies?.access_token
      ) {
        return next();
      }

      const origin = req.headers.origin;

      if (origin) {
        if (!allowedOrigins.includes(origin)) {
          return next(
            new ForbiddenException('Invalid request origin'),
          );
        }

        return next();
      }

      const referer = req.headers.referer;

      if (referer) {
        try {
          const refererOrigin = new URL(referer).origin;

          if (allowedOrigins.includes(refererOrigin)) {
            return next();
          }
        } catch {
          // Invalid Referer
        }
      }

      return next(
        new ForbiddenException('Invalid request origin'),
      );
    },
  );

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );

  const uploadDir = join(process.cwd(), 'uploads');
  await mkdir(uploadDir, { recursive: true });

  app.useStaticAssets(uploadDir, {
    prefix: '/uploads/',
  });

  await app.listen(process.env.PORT ?? 3001);
}

void bootstrap().catch((error: unknown) => {
  console.error('Failed to start backend:', error);
  process.exitCode = 1;
});
