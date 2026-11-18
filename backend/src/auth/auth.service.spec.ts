
import { Test, TestingModule } from '@nestjs/testing';
import { JwtService } from '@nestjs/jwt';
import { UnauthorizedException } from '@nestjs/common';
import { vi, describe, it, expect, beforeEach } from 'vitest';
import * as bcrypt from 'bcrypt';

import { AuthService } from './auth.service.js';
import { UsersService } from '../users/users.service.js';
import { User, UserRole } from '../users/entities/user.entity.js';

describe('AuthService', () => {
  let service: AuthService;

  const usersService = {
    findByEmail: vi.fn(),
  };

  const jwtService = {
    signAsync: vi.fn(),
  };

  beforeEach(async () => {
    vi.clearAllMocks();

    const module: TestingModule =
      await Test.createTestingModule({
        providers: [
          AuthService,
          {
            provide: UsersService,
            useValue: usersService,
          },
          {
            provide: JwtService,
            useValue: jwtService,
          },
        ],
      }).compile();

    service = module.get(AuthService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('rejects inactive users', async () => {
    usersService.findByEmail.mockResolvedValue({
      id: '1',
      email: 'test@example.com',
      isActive: false,
    });

    await expect(
      service.validateUser('test@example.com', 'password123'),
    ).rejects.toThrow(UnauthorizedException);
  });

  it('rejects unknown users', async () => {
    usersService.findByEmail.mockResolvedValue(null);

    await expect(
      service.validateUser('missing@example.com', 'password123'),
    ).rejects.toThrow(UnauthorizedException);
  });

  it('accepts valid credentials', async () => {
    const passwordHash = await bcrypt.hash('password123', 4);

    usersService.findByEmail.mockResolvedValue({
      id: '1',
      email: 'test@example.com',
      passwordHash,
      isActive: true,
    });

    const user = await service.validateUser(
      'test@example.com',
      'password123',
    );

    expect(user.id).toBe('1');
  });

  it('rejects incorrect passwords', async () => {
    const passwordHash = await bcrypt.hash('correct123', 4);

    usersService.findByEmail.mockResolvedValue({
      id: '1',
      email: 'test@example.com',
      passwordHash,
      isActive: true,
    });

    await expect(
      service.validateUser('test@example.com', 'wrong12345'),
    ).rejects.toThrow(UnauthorizedException);
  });

  it('creates a JWT', async () => {
    const user = {
      id: '1',
      email: 'test@example.com',
      role: UserRole.ADMIN,
    } as User;

    jwtService.signAsync.mockResolvedValue('test-token');

    await expect(service.login(user)).resolves.toEqual({
      accessToken: 'test-token',
    });

    expect(jwtService.signAsync).toHaveBeenCalledWith({
      sub: user.id,
      email: user.email,
      role: user.role,
    });
  });
});
