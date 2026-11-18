
import {
  IsBoolean,
  IsEnum,
  IsOptional,
} from 'class-validator';

import { UserRole } from '../entities/user.entity.js';

export class UpdateAdminUserDto {
  @IsOptional()
  @IsEnum(UserRole)
  role?: UserRole;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}
