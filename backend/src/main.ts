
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

  app.setGlobalPrefix('api/v1');

  const allowedOrigins = (
    process.env.FRONTEND_URLS ?? 'http://localhost:3000'
  )
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);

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

  app.use(
    (req: Request, _res: Response, next: NextFunction) => {
      const unsafeMethods = [
        'POST',
        'PUT',
        'PATCH',
        'DELETE',
      ];

      const hasAuthCookie = Boolean(
        req.cookies?.access_token,
      );

      if (unsafeMethods.includes(req.method) && hasAuthCookie) {
        const origin = req.headers.origin;

        if (origin && !allowedOrigins.includes(origin)) {
          return next(
            new ForbiddenException('Invalid request origin'),
          );
        }
      }

      next();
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

bootstrap();
