
import {
  ArrayMinSize,
  ArrayUnique,
  IsArray,
  IsBoolean,
  IsDateString,
  IsEnum,
  IsOptional,
  IsString,
  IsUUID,
  ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';

import { NewsStatus } from '../entities/news.entity.js';
import { NewsLocale } from '../entities/news-translation.entity.js';

class NewsTranslationDto {
  @IsEnum(NewsLocale)
  locale: NewsLocale;

  @IsString()
  title: string;

  @IsString()
  slug: string;

  @IsString()
  excerpt: string;

  @IsString()
  content: string;

  @IsOptional()
  @IsString()
  seoTitle?: string;

  @IsOptional()
  @IsString()
  seoDescription?: string;
}

export class CreateNewsDto {
  @IsOptional()
  @IsUUID()
  coverMediaId?: string;

  @IsOptional()
  @IsEnum(NewsStatus)
  status?: NewsStatus;

  @IsOptional()
  @IsBoolean()
  featured?: boolean;

  @IsOptional()
  @IsDateString()
  publishedAt?: string;

  @IsArray()
  @ArrayMinSize(1)
  @ArrayUnique(
    (item: NewsTranslationDto) => item?.locale,
  )
  @ValidateNested({ each: true })
  @Type(() => NewsTranslationDto)
  translations: NewsTranslationDto[];
}
