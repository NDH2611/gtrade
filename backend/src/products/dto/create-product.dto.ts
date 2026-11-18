
import {
  ArrayMinSize,
  ArrayUnique,
  IsArray,
  IsBoolean,
  IsEnum,
  IsInt,
  IsObject,
  IsOptional,
  IsString,
  IsUUID,
  Min,
  ValidateBy,
  ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';

import { ProductStatus } from '../entities/product.entity.js';
import { ProductLocale } from '../entities/product-translation.entity.js';

export const IsStringRecord = () =>
  ValidateBy({
    name: 'isStringRecord',
    validator: {
      validate(value: unknown) {
        return (
          typeof value === 'object' &&
          value !== null &&
          !Array.isArray(value) &&
          Object.values(value).every(
            (item) => typeof item === 'string',
          )
        );
      },
      defaultMessage() {
        return 'specifications must be an object with string values';
      },
    },
  });

class ProductTranslationDto {
  @IsEnum(ProductLocale)
  locale: ProductLocale;

  @IsString()
  name: string;

  @IsString()
  slug: string;

  @IsString()
  shortDescription: string;

  @IsString()
  description: string;

  @IsOptional()
  @IsObject()
  @IsStringRecord()
  specifications?: Record<string, string>;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  applications?: string[];

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  features?: string[];

  @IsOptional()
  @IsString()
  seoTitle?: string;

  @IsOptional()
  @IsString()
  seoDescription?: string;
}

export class CreateProductDto {
  @IsOptional()
  @IsUUID()
  coverMediaId?: string;

  @IsOptional()
  @IsEnum(ProductStatus)
  status?: ProductStatus;

  @IsOptional()
  @IsBoolean()
  featured?: boolean;

  @IsOptional()
  @IsInt()
  @Min(0)
  sortOrder?: number;

  @IsArray()
  @ArrayMinSize(1)
  @ArrayUnique(
    (item: ProductTranslationDto) => item?.locale,
  )
  @ValidateNested({ each: true })
  @Type(() => ProductTranslationDto)
  translations: ProductTranslationDto[];
}
