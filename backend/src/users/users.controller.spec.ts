
import { Test, TestingModule } from '@nestjs/testing';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { UsersController } from './users.controller.js';
import { UsersService } from './users.service.js';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { RolesGuard } from '../auth/guards/roles.guard.js';
import { UserRole } from './entities/user.entity.js';

describe('UsersController', () => {
  let controller: UsersController;

  const usersService = {
    findAllAdminUsers: vi.fn(),
    createAdminUser: vi.fn(),
    updateAdminUser: vi.fn(),
  };

  beforeEach(async () => {
    vi.clearAllMocks();

    const module: TestingModule =
      await Test.createTestingModule({
        controllers: [UsersController],
        providers: [
          {
            provide: UsersService,
            useValue: usersService,
          },
        ],
      })
        .overrideGuard(JwtAuthGuard)
        .useValue({ canActivate: () => true })
        .overrideGuard(RolesGuard)
        .useValue({ canActivate: () => true })
        .compile();

    controller = module.get<UsersController>(UsersController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  it('returns admin users', async () => {
    const users = [
      {
        id: '1',
        email: 'admin@example.com',
        role: UserRole.SUPER_ADMIN,
      },
    ];

    usersService.findAllAdminUsers.mockResolvedValue(users);

    await expect(controller.findAll()).resolves.toEqual(users);
  });

  it('creates an admin user', async () => {
    const dto = {
      email: 'editor@example.com',
      password: 'Password123!',
      role: UserRole.EDITOR,
    };

    usersService.createAdminUser.mockResolvedValue({
      id: '2',
      email: dto.email,
      role: dto.role,
    });

    const result = await controller.create(dto);

    expect(result.email).toBe(dto.email);
    expect(usersService.createAdminUser)
      .toHaveBeenCalledWith(dto);
  });

  it('updates an admin user', async () => {
    const dto = {
      role: UserRole.ADMIN,
    };

    usersService.updateAdminUser.mockResolvedValue({
      id: 'target-id',
      role: UserRole.ADMIN,
    });

    const request = {
      user: { id: 'current-admin-id' },
    };

    const result = await controller.update(
      'target-id',
      dto,
      request as any,
    );

    expect(result.role).toBe(UserRole.ADMIN);

    expect(usersService.updateAdminUser)
      .toHaveBeenCalledWith(
        'target-id',
        dto,
        'current-admin-id',
      );
  });
});
