import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';

import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import {
  Lead,
  LeadStatus,
} from './entities/lead.entity.js';
import { LeadsRepository } from './leads.repository.js';
import { CreateLeadDto } from './dto/create-lead.dto.js';

import {
  Product,
  ProductStatus,
} from '../products/entities/product.entity.js';

@Injectable()
export class LeadsService {
  constructor(
    private readonly leadsRepository: LeadsRepository,

    @InjectRepository(Product)
    private readonly productRepository: Repository<Product>,
  ) {}

  async create(
    dto: CreateLeadDto,
  ): Promise<{ message: string }> {
    if (dto.website) {
      throw new BadRequestException('Invalid submission');
    }
    let product: Product | null = null;

    if (dto.productId) {
      product = await this.productRepository.findOne({
        where: {
          id: dto.productId,
        },
      });

      if (
        !product ||
        product.status !== ProductStatus.PUBLISHED
      ) {
        throw new NotFoundException('Product not found');
      }
    }

    const lead = this.leadsRepository.create({
      name: dto.name,
      company: dto.company ?? null,
      email: dto.email,
      phone: dto.phone ?? null,
      country: dto.country ?? null,
      message: dto.message,
      source: dto.source ?? null,
      productId: dto.productId ?? null,
      product,
    });

    await this.leadsRepository.save(lead);

    return {
      message: 'Your request has been submitted successfully',
    };
  }

  async findById(id: string): Promise<Lead> {
    const lead = await this.leadsRepository.findById(id);

    if (!lead) {
      throw new NotFoundException('Lead not found');
    }

    return lead;
  }
  async findAll(): Promise<Lead[]> {
    return this.leadsRepository.findAll();
  }

  async updateStatus(
    id: string,
    status: LeadStatus,
  ): Promise<Lead> {
    const lead = await this.leadsRepository.findById(id);

    if (!lead) {
      throw new NotFoundException('Lead not found');
    }

    lead.status = status;

    return this.leadsRepository.save(lead);
  }
}