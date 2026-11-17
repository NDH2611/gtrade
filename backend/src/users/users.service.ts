
import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import * as bcrypt from 'bcrypt';

import { User, UserRole } from './entities/user.entity.js';
import { CreateAdminUserDto } from './dto/create-admin-user.dto.js';
import { UpdateAdminUserDto } from './dto/update-admin-user.dto.js';

@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(User)
    private readonly usersRepository: Repository<User>,
    private readonly dataSource: DataSource,
  ) {}

  async findByEmail(email: string): Promise<User | null> {
    return this.usersRepository
      .createQueryBuilder('user')
      .addSelect('user.passwordHash')
      .where('user.email = :email', { email })
      .getOne();
  }

  async findById(id: string): Promise<User | null> {
    return this.usersRepository.findOne({
      where: { id },
    });
  }

  async findAllAdminUsers(): Promise<User[]> {
    return this.usersRepository.find({
      order: { createdAt: 'DESC' },
    });
  }

  async createAdminUser(dto: CreateAdminUserDto) {
    const email = dto.email.trim().toLowerCase();

    const existing = await this.findByEmail(email);

    if (existing) {
      throw new ConflictException('Email already exists');
    }

    const user = this.usersRepository.create({
      email,
      passwordHash: await bcrypt.hash(dto.password, 12),
      role: dto.role,
      isActive: true,
    });

    try {
      const saved = await this.usersRepository.save(user);

      return {
        id: saved.id,
        email: saved.email,
        role: saved.role,
        isActive: saved.isActive,
        createdAt: saved.createdAt,
      };
    } catch (error: unknown) {
      const dbError = error as {
        code?: string;
        driverError?: {
          code?: string;
          constraint?: string;
        };
      };

      if (
        dbError?.driverError?.code === '23505' ||
        dbError?.code === '23505'
      ) {
        throw new ConflictException('Email already exists');
      }

      throw error;
    }
  }

  async updateAdminUser(
    id: string,
    dto: UpdateAdminUserDto,
    currentUserId: string,
  ) {
    if (
      dto.role === undefined &&
      dto.isActive === undefined
    ) {
      throw new BadRequestException('No fields to update');
    }

    return this.dataSource.transaction(async (manager) => {
      // Serialize role/status updates through this service.
      await manager.query(
        'SELECT pg_advisory_xact_lock($1, $2)',
        [2026, 11018],
      );

      const repository = manager.getRepository(User);

      const user = await repository.findOne({
        where: { id },
        lock: { mode: 'pessimistic_write' },
      });

      if (!user) {
        throw new NotFoundException('User not found');
      }

      const selfDemotion =
        id === currentUserId &&
        dto.role !== undefined &&
        dto.role !== UserRole.SUPER_ADMIN;

      const selfDeactivation =
        id === currentUserId &&
        dto.isActive === false;

      if (selfDemotion || selfDeactivation) {
        throw new ForbiddenException(
          'Cannot remove your own super admin access',
        );
      }

      const removesSuperAdmin =
        user.role === UserRole.SUPER_ADMIN &&
        user.isActive &&
        (
          (dto.role !== undefined &&
            dto.role !== UserRole.SUPER_ADMIN) ||
          dto.isActive === false
        );

      if (removesSuperAdmin) {
        const activeSuperAdmins = await repository.count({
          where: {
            role: UserRole.SUPER_ADMIN,
            isActive: true,
          },
        });

        if (activeSuperAdmins <= 1) {
          throw new ConflictException(
            'Cannot remove the last active super admin',
          );
        }
      }

      if (dto.role !== undefined) {
        user.role = dto.role;
      }

      if (dto.isActive !== undefined) {
        user.isActive = dto.isActive;
      }

      const saved = await repository.save(user);

      return {
        id: saved.id,
        email: saved.email,
        role: saved.role,
        isActive: saved.isActive,
        updatedAt: saved.updatedAt,
      };
    });
  }
}
