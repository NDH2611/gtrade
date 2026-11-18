
import { Test } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { LeadsService } from './leads.service.js';
import { LeadsRepository } from './leads.repository.js';
import { Product, ProductStatus } from '../products/entities/product.entity.js';
import { LeadStatus } from './entities/lead.entity.js';

describe('LeadsService business rules', () => {
  let service: LeadsService;

  const leads = {
    create: vi.fn(),
    save: vi.fn(),
    findById: vi.fn(),
    findAll: vi.fn(),
  };

  const products = {
    findOne: vi.fn(),
  };

  const validLead = {
    name: 'Test Customer',
    email: 'customer@example.com',
    message: 'Please send a quotation',
  };

  beforeEach(async () => {
    vi.resetAllMocks();

    leads.create.mockImplementation((data) => ({ ...data }));
    leads.save.mockImplementation(async (lead) => lead);

    const module = await Test.createTestingModule({
      providers: [
        LeadsService,
        { provide: LeadsRepository, useValue: leads },
        { provide: getRepositoryToken(Product), useValue: products },
      ],
    }).compile();

    service = module.get(LeadsService);
  });

  it('accepts a valid lead without product', async () => {
    const result = await service.create(validLead);

    expect(result.message).toBe(
      'Your request has been submitted successfully',
    );
    expect(leads.save).toHaveBeenCalledOnce();
    expect(products.findOne).not.toHaveBeenCalled();
  });

  it('rejects honeypot submissions', async () => {
    await expect(
      service.create({
        ...validLead,
        website: 'https://spam.example',
      }),
    ).rejects.toMatchObject({ status: 400 });

    expect(leads.save).not.toHaveBeenCalled();
  });

  it('accepts leads linked to published products', async () => {
    const product = {
      id: 'product-id',
      status: ProductStatus.PUBLISHED,
    };

    products.findOne.mockResolvedValue(product);

    await service.create({
      ...validLead,
      productId: 'product-id',
    });

    expect(products.findOne).toHaveBeenCalledWith({
      where: { id: 'product-id' },
    });

    expect(leads.create).toHaveBeenCalledWith(
      expect.objectContaining({
        productId: 'product-id',
        product,
      }),
    );
  });

  it.each([
    ProductStatus.DRAFT,
    ProductStatus.ARCHIVED,
  ])('rejects leads linked to %s products', async (status) => {
    products.findOne.mockResolvedValue({
      id: 'product-id',
      status,
    });

    await expect(
      service.create({
        ...validLead,
        productId: 'product-id',
      }),
    ).rejects.toMatchObject({ status: 404 });

    expect(leads.save).not.toHaveBeenCalled();
  });

  it('rejects leads linked to missing products', async () => {
    products.findOne.mockResolvedValue(null);

    await expect(
      service.create({
        ...validLead,
        productId: 'missing-id',
      }),
    ).rejects.toMatchObject({ status: 404 });
  });

  it('rejects missing leads', async () => {
    leads.findById.mockResolvedValue(null);

    await expect(service.findById('missing-id'))
      .rejects.toMatchObject({ status: 404 });
  });

  it('updates lead status', async () => {
    leads.findById.mockResolvedValue({
      id: 'lead-id',
      status: LeadStatus.NEW,
    });

    const result = await service.updateStatus(
      'lead-id',
      LeadStatus.CONTACTED,
    );

    expect(result.status).toBe(LeadStatus.CONTACTED);
    expect(leads.save).toHaveBeenCalledOnce();
  });

  it('rejects status updates for missing leads', async () => {
    leads.findById.mockResolvedValue(null);

    await expect(
      service.updateStatus('missing-id', LeadStatus.CONTACTED),
    ).rejects.toMatchObject({ status: 404 });
  });
});
