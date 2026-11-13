
import { randomUUID } from 'node:crypto';
import { join } from 'node:path';

import {
  BadRequestException,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Post,
  Req,
  UploadedFile,
  UseGuards,
  UseInterceptors,
  Delete,
} from '@nestjs/common';

import {
  FileInterceptor,
} from '@nestjs/platform-express';

import { diskStorage } from 'multer';
import type { Request } from 'express';

import { MediaService } from './media.service.js';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { RolesGuard } from '../auth/guards/roles.guard.js';
import { Roles } from '../auth/decorators/roles.decorator.js';
import { User, UserRole } from '../users/entities/user.entity.js';

const allowedMimeTypes: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
};

@Controller('media')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(
  UserRole.ADMIN,
  UserRole.SUPER_ADMIN,
  UserRole.EDITOR,
)
export class MediaController {
  constructor(
    private readonly mediaService: MediaService,
  ) {}

  @Post('upload')
  @UseInterceptors(
    FileInterceptor('file', {
      storage: diskStorage({
        destination: join(process.cwd(), 'uploads'),
        filename: (_request, file, callback) => {
          const extension = allowedMimeTypes[file.mimetype];

          callback(null, `${randomUUID()}.${extension}`);
        },
      }),
      limits: {
        fileSize: 5 * 1024 * 1024,
      },
      fileFilter: (_request, file, callback) => {
        if (!allowedMimeTypes[file.mimetype]) {
          return callback(
            new BadRequestException(
              'Only JPEG, PNG and WebP images are allowed',
            ),
            false,
          );
        }

        callback(null, true);
      },
    }),
  )
  upload(
    @UploadedFile() file: Express.Multer.File,
    @Req() request: Request & { user: User },
  ) {
    if (!file) {
      throw new BadRequestException('Image file is required');
    }

    return this.mediaService.upload(file, request.user.id);
  }
  
  @Delete(':id')
  delete(
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.mediaService.delete(id);
  }

  @Get('admin/all')
  findAll() {
    return this.mediaService.findAll();
  }

  @Get(':id')
  findById(
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.mediaService.findById(id);
  }
}
