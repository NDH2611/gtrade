
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { UsersService } from './users.service.js';
import { User } from './entities/user.entity.js';

describe('UsersService', () => {
  let service: UsersService;

  const queryBuilder = {
    addSelect: vi.fn(),
    where: vi.fn(),
    getOne: vi.fn(),
  };

  const repository = {
    createQueryBuilder: vi.fn(),
    findOne: vi.fn(),
  };

  beforeEach(async () => {
    vi.clearAllMocks();

    queryBuilder.addSelect.mockReturnValue(queryBuilder);
    queryBuilder.where.mockReturnValue(queryBuilder);

    repository.createQueryBuilder.mockReturnValue(
      queryBuilder,
    );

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

    service = module.get<UsersService>(UsersService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('finds user by email including passwordHash', async () => {
    const user = {
      id: '1',
      email: 'test@example.com',
      passwordHash: 'hashed-password',
    };

    queryBuilder.getOne.mockResolvedValue(user);

    await expect(
      service.findByEmail(user.email),
    ).resolves.toEqual(user);

    expect(repository.createQueryBuilder)
      .toHaveBeenCalledWith('user');

    expect(queryBuilder.addSelect)
      .toHaveBeenCalledWith('user.passwordHash');

    expect(queryBuilder.where).toHaveBeenCalledWith(
      'user.email = :email',
      { email: user.email },
    );
  });

  it('returns null when email does not exist', async () => {
    queryBuilder.getOne.mockResolvedValue(null);

    await expect(
      service.findByEmail('missing@example.com'),
    ).resolves.toBeNull();
  });

  it('finds user by id without explicitly selecting passwordHash', async () => {
    const user = {
      id: '1',
      email: 'test@example.com',
    };

    repository.findOne.mockResolvedValue(user);

    await expect(
      service.findById(user.id),
    ).resolves.toEqual(user);

    expect(repository.findOne).toHaveBeenCalledWith({
      where: { id: user.id },
    });
  });

  it('returns null when user id does not exist', async () => {
    repository.findOne.mockResolvedValue(null);

    await expect(
      service.findById('missing-id'),
    ).resolves.toBeNull();
  });
});
