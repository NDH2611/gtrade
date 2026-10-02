import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { Lead } from './entities/lead.entity.js';
import { Product } from '../products/entities/product.entity.js';

import { LeadsController } from './leads.controller.js';
import { LeadsService } from './leads.service.js';
import { LeadsRepository } from './leads.repository.js';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      Lead,
      Product,
    ]),
  ],
  controllers: [LeadsController],
  providers: [
    LeadsService,
    LeadsRepository,
  ],
  exports: [LeadsService],
})
export class LeadsModule {}