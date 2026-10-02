import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { Lead, LeadStatus } from './entities/lead.entity.js';

@Injectable()
export class LeadsRepository {
  constructor(
    @InjectRepository(Lead)
    private readonly repository: Repository<Lead>,
  ) {}

  create(data: Partial<Lead>): Lead {
    return this.repository.create(data);
  }

  save(lead: Lead): Promise<Lead> {
    return this.repository.save(lead);
  }

  findById(id: string): Promise<Lead | null> {
    return this.repository.findOne({
      where: { id },
      relations: {
        product: true,
      },
    });
  }
  findAll(): Promise<Lead[]> {
    return this.repository.find({
      relations: {
        product: true,
      },
      order: {
        createdAt: 'DESC',
      },
    });
  }
}