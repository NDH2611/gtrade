
import 'reflect-metadata';
import { Test } from '@nestjs/testing';
import {
  INestApplication,
  ValidationPipe,
} from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { JwtModule, JwtService } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';
import cookieParser from 'cookie-parser';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

import { UsersController } from './users.controller.js';
import { UsersService } from './users.service.js';
import { UserRole } from './entities/user.entity.js';
import { JwtStrategy } from '../auth/strategies/jwt.strategy.js';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { RolesGuard } from '../auth/guards/roles.guard.js';

describe('Users HTTP API', () => {
  let app: INestApplication;
  let jwtService: JwtService;

  const secret = 'test-only-secret-at-least-32-characters-long';

  const superAdmin = {
    id: '11111111-1111-4111-8111-111111111111',
    email: 'super@example.com',
    role: UserRole.SUPER_ADMIN,
    isActive: true,
  };

  const editor = {
    id: '22222222-2222-4222-8222-222222222222',
    email: 'editor@example.com',
    role: UserRole.EDITOR,
    isActive: true,
  };

  const usersService = {
    findById: vi.fn(),
    findAllAdminUsers: vi.fn(),
    createAdminUser: vi.fn(),
    updateAdminUser: vi.fn(),
  };

  const cookieFor = (user: typeof superAdmin) => {
    const token = jwtService.sign({
      sub: user.id,
      email: user.email,
      role: user.role,
    });

    return `access_token=${token}`;
  };

  beforeAll(async () => {
    const module = await Test.createTestingModule({
      imports: [
        ConfigModule.forRoot({
          ignoreEnvFile: true,
          load: [() => ({ JWT_SECRET: secret })],
        }),
        PassportModule,
        JwtModule.register({
          secret,
        }),
      ],
      controllers: [UsersController],
      providers: [
        JwtStrategy,
        JwtAuthGuard,
        RolesGuard,
        {
          provide: UsersService,
          useValue: usersService,
        },
      ],
    }).compile();

    app = module.createNestApplication();

    app.use(cookieParser());
    app.setGlobalPrefix('api/v1');
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
      }),
    );

    await app.init();

    jwtService = module.get(JwtService);
  });

  beforeEach(() => {
    vi.clearAllMocks();

    usersService.findById.mockImplementation(async (id: string) => {
      if (id === superAdmin.id) return superAdmin;
      if (id === editor.id) return editor;
      return null;
    });

    usersService.findAllAdminUsers.mockResolvedValue([
      superAdmin,
      editor,
    ]);
  });

  afterAll(async () => {
    await app?.close();
  });

  const url = '/api/v1/users/admin';

  it('returns 401 without a JWT cookie', async () => {
    await request(app.getHttpServer())
      .get(`${url}/all`)
      .expect(401);
  });

  it('returns 401 with an invalid JWT', async () => {
    await request(app.getHttpServer())
      .get(`${url}/all`)
      .set('Cookie', 'access_token=invalid-token')
      .expect(401);
  });

  it('returns 403 for EDITOR', async () => {
    await request(app.getHttpServer())
      .get(`${url}/all`)
      .set('Cookie', cookieFor(editor))
      .expect(403);
  });

  it('returns 200 for SUPER_ADMIN', async () => {
    const response = await request(app.getHttpServer())
      .get(`${url}/all`)
      .set('Cookie', cookieFor(superAdmin))
      .expect(200);

    expect(response.body).toHaveLength(2);
    expect(usersService.findAllAdminUsers)
      .toHaveBeenCalledOnce();
  });

  it('returns 201 when creating an admin user', async () => {
    usersService.createAdminUser.mockResolvedValue({
      id: '33333333-3333-4333-8333-333333333333',
      email: 'new@example.com',
      role: UserRole.EDITOR,
      isActive: true,
    });

    const response = await request(app.getHttpServer())
      .post(url)
      .set('Cookie', cookieFor(superAdmin))
      .send({
        email: 'new@example.com',
        password: 'Password123!',
        role: UserRole.EDITOR,
      })
      .expect(201);

    expect(response.body.email).toBe('new@example.com');
  });

  it('returns 400 for invalid create body', async () => {
    await request(app.getHttpServer())
      .post(url)
      .set('Cookie', cookieFor(superAdmin))
      .send({
        email: 'not-an-email',
        password: '123',
        role: 'INVALID_ROLE',
      })
      .expect(400);

    expect(usersService.createAdminUser)
      .not.toHaveBeenCalled();
  });

  it('returns 200 when updating a user', async () => {
    usersService.updateAdminUser.mockResolvedValue({
      id: editor.id,
      role: UserRole.ADMIN,
      isActive: true,
    });

    const response = await request(app.getHttpServer())
      .patch(`${url}/${editor.id}`)
      .set('Cookie', cookieFor(superAdmin))
      .send({
        role: UserRole.ADMIN,
      })
      .expect(200);

    expect(response.body.role).toBe(UserRole.ADMIN);

    expect(usersService.updateAdminUser)
      .toHaveBeenCalledWith(
        editor.id,
        { role: UserRole.ADMIN },
        superAdmin.id,
      );
  });

  it('returns 400 for invalid UUID', async () => {
    await request(app.getHttpServer())
      .patch(`${url}/not-a-uuid`)
      .set('Cookie', cookieFor(superAdmin))
      .send({ role: UserRole.ADMIN })
      .expect(400);
  });

  it('returns 400 for invalid update body', async () => {
    await request(app.getHttpServer())
      .patch(`${url}/${editor.id}`)
      .set('Cookie', cookieFor(superAdmin))
      .send({ isActive: 'not-boolean' })
      .expect(400);
  });

  it('returns 401 when account is deactivated', async () => {
    usersService.findById.mockResolvedValue({
      ...superAdmin,
      isActive: false,
    });

    await request(app.getHttpServer())
      .get(`${url}/all`)
      .set('Cookie', cookieFor(superAdmin))
      .expect(401);
  });
});
