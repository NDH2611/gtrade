
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import * as bcrypt from 'bcrypt';

import { UsersService } from './users.service.js';
import { User, UserRole } from './entities/user.entity.js';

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
    find: vi.fn(),
    create: vi.fn(),
    save: vi.fn(),
    count: vi.fn(),
  };

  const manager = {
    query: vi.fn(),
    getRepository: vi.fn(),
  };

  const dataSource = {
    transaction: vi.fn(),
  };

  const makeUser = (overrides: Record<string, unknown> = {}) => ({
    id: 'user-1',
    email: 'editor@example.com',
    role: UserRole.EDITOR,
    isActive: true,
    createdAt: new Date('2026-01-01'),
    updatedAt: new Date('2026-01-01'),
    ...overrides,
  });

  beforeEach(async () => {
    vi.resetAllMocks();

    queryBuilder.addSelect.mockReturnValue(queryBuilder);
    queryBuilder.where.mockReturnValue(queryBuilder);
    repository.createQueryBuilder.mockReturnValue(queryBuilder);

    repository.create.mockImplementation((data) => ({ ...data }));

    repository.save.mockImplementation(async (user) => ({
      ...user,
      id: user.id ?? 'new-user-id',
      createdAt: user.createdAt ?? new Date('2026-01-01'),
      updatedAt: new Date('2026-01-01'),
    }));

    manager.query.mockResolvedValue([]);
    manager.getRepository.mockReturnValue(repository);

    dataSource.transaction.mockImplementation(
      async (callback) => callback(manager),
    );

    const module: TestingModule =
      await Test.createTestingModule({
        providers: [
          UsersService,
          {
            provide: getRepositoryToken(User),
            useValue: repository,
          },
          {
            provide: DataSource,
            useValue: dataSource,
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

    await expect(service.findByEmail(user.email))
      .resolves.toEqual(user);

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

    await expect(service.findByEmail('missing@example.com'))
      .resolves.toBeNull();
  });

  it('finds user by id without selecting passwordHash', async () => {
    const user = makeUser();
    repository.findOne.mockResolvedValue(user);

    await expect(service.findById(user.id))
      .resolves.toEqual(user);

    expect(repository.findOne).toHaveBeenCalledWith({
      where: { id: user.id },
    });
  });

  it('returns null when user id does not exist', async () => {
    repository.findOne.mockResolvedValue(null);

    await expect(service.findById('missing-id'))
      .resolves.toBeNull();
  });

  it('lists users without selecting passwordHash', async () => {
    const users = [makeUser()];
    repository.find.mockResolvedValue(users);

    await expect(service.findAllAdminUsers())
      .resolves.toEqual(users);

    expect(repository.find).toHaveBeenCalledWith({
      order: { createdAt: 'DESC' },
    });
  });

  it('creates user with normalized email and hashed password', async () => {
    queryBuilder.getOne.mockResolvedValue(null);

    const result = await service.createAdminUser({
      email: ' EDITOR@EXAMPLE.COM ',
      password: 'Password123!',
      role: UserRole.EDITOR,
    });

    expect(result.email).toBe('editor@example.com');
    expect(result.role).toBe(UserRole.EDITOR);
    expect(result.isActive).toBe(true);
    expect(result).not.toHaveProperty('passwordHash');

    const created = repository.create.mock.calls[0][0];

    expect(created.email).toBe('editor@example.com');
    expect(created.passwordHash).not.toBe('Password123!');

    expect(
      await bcrypt.compare(
        'Password123!',
        created.passwordHash,
      ),
    ).toBe(true);
  });

  it('rejects duplicate email', async () => {
    queryBuilder.getOne.mockResolvedValue(makeUser());

    await expect(service.createAdminUser({
      email: 'editor@example.com',
      password: 'Password123!',
      role: UserRole.EDITOR,
    })).rejects.toMatchObject({ status: 409 });

    expect(repository.save).not.toHaveBeenCalled();
  });

  it('updates user role inside a transaction', async () => {
    repository.findOne.mockResolvedValue(makeUser());

    const result = await service.updateAdminUser(
      'user-1',
      { role: UserRole.ADMIN },
      'super-admin-id',
    );

    expect(result.role).toBe(UserRole.ADMIN);
    expect(dataSource.transaction).toHaveBeenCalledOnce();
    expect(manager.query).toHaveBeenCalledWith(
      'SELECT pg_advisory_xact_lock($1, $2)',
      [2026, 11018],
    );
    expect(repository.findOne).toHaveBeenCalledWith({
      where: { id: 'user-1' },
      lock: { mode: 'pessimistic_write' },
    });
    expect(repository.save).toHaveBeenCalledOnce();
  });

  it('deactivates an editor', async () => {
    repository.findOne.mockResolvedValue(makeUser());

    const result = await service.updateAdminUser(
      'user-1',
      { isActive: false },
      'super-admin-id',
    );

    expect(result.isActive).toBe(false);
  });

  it('reactivates an editor', async () => {
    repository.findOne.mockResolvedValue(
      makeUser({ isActive: false }),
    );

    const result = await service.updateAdminUser(
      'user-1',
      { isActive: true },
      'super-admin-id',
    );

    expect(result.isActive).toBe(true);
  });

  it('rejects an empty update', async () => {
    await expect(service.updateAdminUser(
      'user-1',
      {},
      'super-admin-id',
    )).rejects.toMatchObject({ status: 400 });

    expect(dataSource.transaction).not.toHaveBeenCalled();
  });

  it('rejects updating a missing user', async () => {
    repository.findOne.mockResolvedValue(null);

    await expect(service.updateAdminUser(
      'missing-id',
      { role: UserRole.ADMIN },
      'super-admin-id',
    )).rejects.toMatchObject({ status: 404 });
  });

  it('prevents super admin from deactivating themselves', async () => {
    repository.findOne.mockResolvedValue(
      makeUser({
        id: 'super-admin-id',
        role: UserRole.SUPER_ADMIN,
      }),
    );

    await expect(service.updateAdminUser(
      'super-admin-id',
      { isActive: false },
      'super-admin-id',
    )).rejects.toMatchObject({ status: 403 });

    expect(repository.save).not.toHaveBeenCalled();
  });

  it('prevents super admin from demoting themselves', async () => {
    repository.findOne.mockResolvedValue(
      makeUser({
        id: 'super-admin-id',
        role: UserRole.SUPER_ADMIN,
      }),
    );

    await expect(service.updateAdminUser(
      'super-admin-id',
      { role: UserRole.ADMIN },
      'super-admin-id',
    )).rejects.toMatchObject({ status: 403 });
  });

  it('prevents deactivating the last active super admin', async () => {
    repository.findOne.mockResolvedValue(
      makeUser({
        id: 'other-super-admin',
        role: UserRole.SUPER_ADMIN,
      }),
    );
    repository.count.mockResolvedValue(1);

    await expect(service.updateAdminUser(
      'other-super-admin',
      { isActive: false },
      'current-super-admin',
    )).rejects.toMatchObject({ status: 409 });

    expect(repository.save).not.toHaveBeenCalled();
  });

  it('prevents demoting the last active super admin', async () => {
    repository.findOne.mockResolvedValue(
      makeUser({
        id: 'other-super-admin',
        role: UserRole.SUPER_ADMIN,
      }),
    );
    repository.count.mockResolvedValue(1);

    await expect(service.updateAdminUser(
      'other-super-admin',
      { role: UserRole.EDITOR },
      'current-super-admin',
    )).rejects.toMatchObject({ status: 409 });
  });

  it('allows demoting a super admin when another remains', async () => {
    repository.findOne.mockResolvedValue(
      makeUser({
        id: 'other-super-admin',
        role: UserRole.SUPER_ADMIN,
      }),
    );
    repository.count.mockResolvedValue(2);

    const result = await service.updateAdminUser(
      'other-super-admin',
      { role: UserRole.ADMIN },
      'current-super-admin',
    );

    expect(result.role).toBe(UserRole.ADMIN);
  });

  it('checks active super admin count before removing access', async () => {
    repository.findOne.mockResolvedValue(
      makeUser({
        id: 'other-super-admin',
        role: UserRole.SUPER_ADMIN,
      }),
    );
    repository.count.mockResolvedValue(2);

    await service.updateAdminUser(
      'other-super-admin',
      { isActive: false },
      'current-super-admin',
    );

    expect(repository.count).toHaveBeenCalledWith({
      where: {
        role: UserRole.SUPER_ADMIN,
        isActive: true,
      },
    });
  });

  it('does not count super admins when updating an editor', async () => {
    repository.findOne.mockResolvedValue(makeUser());

    await service.updateAdminUser(
      'user-1',
      { role: UserRole.ADMIN },
      'super-admin-id',
    );

    expect(repository.count).not.toHaveBeenCalled();
  });

  it('returns 409 for PostgreSQL duplicate email', async () => {
    queryBuilder.getOne.mockResolvedValue(null);

    repository.save.mockRejectedValue({
      code: '23505',
    });

    await expect(
      service.createAdminUser({
        email: 'duplicate@example.com',
        password: 'Password123!',
        role: UserRole.EDITOR,
      }),
    ).rejects.toMatchObject({
      status: 409,
    });
  });

  it('preserves unrelated database errors', async () => {
    queryBuilder.getOne.mockResolvedValue(null);

    const databaseError = new Error('Database unavailable');
    repository.save.mockRejectedValue(databaseError);

    await expect(
      service.createAdminUser({
        email: 'new@example.com',
        password: 'Password123!',
        role: UserRole.EDITOR,
      }),
    ).rejects.toBe(databaseError);
  });
});
