
import { Test, TestingModule } from '@nestjs/testing';
import { ThrottlerGuard } from '@nestjs/throttler';
import { vi, describe, it, expect, beforeEach } from 'vitest';

import { AuthController } from './auth.controller.js';
import { AuthService } from './auth.service.js';

describe('AuthController', () => {
  let controller: AuthController;

  const authService = {
    validateUser: vi.fn(),
    login: vi.fn(),
  };

  beforeEach(async () => {
    vi.clearAllMocks();

    const module: TestingModule =
      await Test.createTestingModule({
        controllers: [AuthController],
        providers: [
          {
            provide: AuthService,
            useValue: authService,
          },
        ],
      })
        .overrideGuard(ThrottlerGuard)
        .useValue({
          canActivate: () => true,
        })
        .compile();

    controller = module.get(AuthController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  it('logs out and clears cookie', () => {
    const response = {
      clearCookie: vi.fn(),
    };

    const result = controller.logout(
      response as any,
    );

    expect(response.clearCookie).toHaveBeenCalledWith(
      'access_token',
      expect.objectContaining({
        httpOnly: true,
        path: '/',
      }),
    );

    expect(result).toEqual({
      message: 'Logged out successfully',
    });
  });
});
