
import { Test, TestingModule } from '@nestjs/testing';
import { ServiceUnavailableException } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { HealthController } from './health.controller.js';

describe('HealthController', () => {
  let controller: HealthController;

  const mockDataSource = {
    query: vi.fn(),
  };

  beforeEach(async () => {
    vi.clearAllMocks();

    const module: TestingModule =
      await Test.createTestingModule({
        controllers: [HealthController],
        providers: [
          {
            provide: DataSource,
            useValue: mockDataSource,
          },
        ],
      }).compile();

    controller = module.get<HealthController>(
      HealthController,
    );
  });

  it('returns ok when database is connected', async () => {
    mockDataSource.query.mockResolvedValue([{ '?column?': 1 }]);

    await expect(controller.check()).resolves.toMatchObject({
      status: 'ok',
      database: 'connected',
    });

    expect(mockDataSource.query).toHaveBeenCalledWith('SELECT 1');
  });

  it('throws 503 when database is disconnected', async () => {
    mockDataSource.query.mockRejectedValue(
      new Error('Database connection lost'),
    );

    await expect(controller.check()).rejects.toThrow(
      ServiceUnavailableException,
    );
  });
});
