
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { vi, describe, it, expect, beforeEach } from 'vitest';

import { UsersService } from './users.service.js';
import { User } from './entities/user.entity.js';

describe('UsersService', () => {
  let service: UsersService;

  const repository = {
    findOne: vi.fn(),
  };

  beforeEach(async () => {
    vi.clearAllMocks();

    const module: TestingModule =
      await Test.createTestingModule({
        providers: [
          UsersService,
          {
            provide: getRepositoryToken(User),
            useValue: repository,
          },
        ],
      }).compile();

    service = module.get(UsersService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('finds user by email', async () => {
    const user = { id: '1', email: 'test@example.com' };
    repository.findOne.mockResolvedValue(user);

    await expect(
      service.findByEmail(user.email),
    ).resolves.toEqual(user);

    expect(repository.findOne).toHaveBeenCalledWith({
      where: { email: user.email },
    });
  });

  it('returns null when user does not exist', async () => {
    repository.findOne.mockResolvedValue(null);

    await expect(
      service.findById('missing-id'),
    ).resolves.toBeNull();
  });
});
