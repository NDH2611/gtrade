
import 'reflect-metadata';
import { Test } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { JwtModule, JwtService } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';
import { ThrottlerModule } from '@nestjs/throttler';
import cookieParser from 'cookie-parser';
import request from 'supertest';
import {
  afterAll,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from 'vitest';

import { ProductsController } from './products/products.controller.js';
import { ProductsService } from './products/products.service.js';
import { NewsController } from './news/news.controller.js';
import { NewsService } from './news/news.service.js';
import { LeadsController } from './leads/leads.controller.js';
import { LeadsService } from './leads/leads.service.js';

import { UsersService } from './users/users.service.js';
import { UserRole } from './users/entities/user.entity.js';
import { JwtStrategy } from './auth/strategies/jwt.strategy.js';
import { JwtAuthGuard } from './auth/guards/jwt-auth.guard.js';
import { RolesGuard } from './auth/guards/roles.guard.js';

describe('Backend API smoke tests', () => {
  let app: INestApplication;
  let jwtService: JwtService;

  const secret = 'smoke-test-secret-at-least-32-characters';

  const users = {
    editor: {
      id: '11111111-1111-4111-8111-111111111111',
      email: 'editor@example.com',
      role: UserRole.EDITOR,
      isActive: true,
    },
    admin: {
      id: '22222222-2222-4222-8222-222222222222',
      email: 'admin@example.com',
      role: UserRole.ADMIN,
      isActive: true,
    },
    superAdmin: {
      id: '33333333-3333-4333-8333-333333333333',
      email: 'super@example.com',
      role: UserRole.SUPER_ADMIN,
      isActive: true,
    },
  };

  const productsService = {
    findAll: vi.fn(),
    findFeatured: vi.fn(),
    findBySlug: vi.fn(),
    incrementView: vi.fn(),
    incrementClick: vi.fn(),
    incrementLike: vi.fn(),
    findAdminAll: vi.fn(),
    findAdminById: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    remove: vi.fn(),
  };

  const newsService = {
    findAll: vi.fn(),
    findFeatured: vi.fn(),
    findBySlug: vi.fn(),
    findAdminAll: vi.fn(),
    findAdminById: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    remove: vi.fn(),
  };

  const leadsService = {
    create: vi.fn(),
    findAll: vi.fn(),
    findById: vi.fn(),
    updateStatus: vi.fn(),
  };

  const usersService = {
    findById: vi.fn(),
  };

  const cookieFor = (user: typeof users.editor) => {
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
        JwtModule.register({ secret }),
        ThrottlerModule.forRoot([
          { ttl: 60000, limit: 10 },
        ]),
      ],
      controllers: [
        ProductsController,
        NewsController,
        LeadsController,
      ],
      providers: [
        JwtStrategy,
        JwtAuthGuard,
        RolesGuard,
        { provide: UsersService, useValue: usersService },
        { provide: ProductsService, useValue: productsService },
        { provide: NewsService, useValue: newsService },
        { provide: LeadsService, useValue: leadsService },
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

    usersService.findById.mockImplementation(async (id: string) =>
      Object.values(users).find((user) => user.id === id) ?? null,
    );

    productsService.findAll.mockResolvedValue([]);
    productsService.findFeatured.mockResolvedValue([]);
    newsService.findAll.mockResolvedValue([]);
    newsService.findFeatured.mockResolvedValue([]);
    leadsService.findAll.mockResolvedValue([]);
  });

  afterAll(async () => {
    await app?.close();
  });

  const base = '/api/v1';

  describe('Products', () => {
    it('allows public product listing', async () => {
      await request(app.getHttpServer())
        .get(`${base}/products`)
        .expect(200);

      expect(productsService.findAll)
        .toHaveBeenCalledWith('vi');
    });

    it('supports English locale', async () => {
      await request(app.getHttpServer())
        .get(`${base}/products?locale=en`)
        .expect(200);

      expect(productsService.findAll)
        .toHaveBeenCalledWith('en');
    });

    it('blocks unauthenticated admin listing', async () => {
      await request(app.getHttpServer())
        .get(`${base}/products/admin/all`)
        .expect(401);
    });

    it('allows EDITOR to view admin products', async () => {
      await request(app.getHttpServer())
        .get(`${base}/products/admin/all`)
        .set('Cookie', cookieFor(users.editor))
        .expect(200);
    });

    it('blocks EDITOR from deleting products', async () => {
      await request(app.getHttpServer())
        .delete(`${base}/products/test-id`)
        .set('Cookie', cookieFor(users.editor))
        .expect(403);

      expect(productsService.remove).not.toHaveBeenCalled();
    });

    it('allows ADMIN to delete products', async () => {
      productsService.remove.mockResolvedValue({
        message: 'Product deleted',
      });

      await request(app.getHttpServer())
        .delete(`${base}/products/test-id`)
        .set('Cookie', cookieFor(users.admin))
        .expect(200);

      expect(productsService.remove)
        .toHaveBeenCalledWith('test-id');
    });
  });

  describe('News', () => {
    it('allows public news listing', async () => {
      await request(app.getHttpServer())
        .get(`${base}/news`)
        .expect(200);

      expect(newsService.findAll)
        .toHaveBeenCalledWith('vi');
    });

    it('supports English locale', async () => {
      await request(app.getHttpServer())
        .get(`${base}/news?locale=en`)
        .expect(200);

      expect(newsService.findAll)
        .toHaveBeenCalledWith('en');
    });

    it('blocks unauthenticated admin listing', async () => {
      await request(app.getHttpServer())
        .get(`${base}/news/admin/all`)
        .expect(401);
    });

    it('allows EDITOR to view admin news', async () => {
      await request(app.getHttpServer())
        .get(`${base}/news/admin/all`)
        .set('Cookie', cookieFor(users.editor))
        .expect(200);
    });

    it('blocks EDITOR from deleting news', async () => {
      await request(app.getHttpServer())
        .delete(`${base}/news/test-id`)
        .set('Cookie', cookieFor(users.editor))
        .expect(403);

      expect(newsService.remove).not.toHaveBeenCalled();
    });

    it('allows ADMIN to delete news', async () => {
      newsService.remove.mockResolvedValue({
        message: 'News deleted',
      });

      await request(app.getHttpServer())
        .delete(`${base}/news/test-id`)
        .set('Cookie', cookieFor(users.admin))
        .expect(200);

      expect(newsService.remove)
        .toHaveBeenCalledWith('test-id');
    });
  });

  describe('Leads', () => {
    it('blocks unauthenticated admin listing', async () => {
      await request(app.getHttpServer())
        .get(`${base}/leads/admin/all`)
        .expect(401);
    });

    it('allows EDITOR to view leads', async () => {
      await request(app.getHttpServer())
        .get(`${base}/leads/admin/all`)
        .set('Cookie', cookieFor(users.editor))
        .expect(200);
    });

    it('rejects invalid lead data', async () => {
      await request(app.getHttpServer())
        .post(`${base}/leads`)
        .send({
          name: '',
          email: 'invalid-email',
          message: '',
        })
        .expect(400);

      expect(leadsService.create).not.toHaveBeenCalled();
    });

    it('rejects invalid UUID when updating lead status', async () => {
      await request(app.getHttpServer())
        .patch(`${base}/leads/not-a-uuid/status`)
        .set('Cookie', cookieFor(users.admin))
        .send({ status: 'CONTACTED' })
        .expect(400);
    });

    it('allows ADMIN to update lead status', async () => {
      const leadId = '44444444-4444-4444-8444-444444444444';

      leadsService.updateStatus.mockResolvedValue({
        id: leadId,
        status: 'CONTACTED',
      });

      await request(app.getHttpServer())
        .patch(`${base}/leads/${leadId}/status`)
        .set('Cookie', cookieFor(users.admin))
        .send({ status: 'CONTACTED' })
        .expect(200);

      expect(leadsService.updateStatus)
        .toHaveBeenCalledWith(leadId, 'CONTACTED');
    });
  });
});
