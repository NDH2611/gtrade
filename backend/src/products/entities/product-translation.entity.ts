import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  Unique,
  UpdateDateColumn,
} from 'typeorm';

import { Product } from './product.entity.js';

export enum ProductLocale {
  VI = 'vi',
  EN = 'en',
}

@Entity('product_translations')
@Unique(['productId', 'locale'])
@Unique(['locale', 'slug'])
export class ProductTranslation {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ManyToOne(() => Product, {
    nullable: false,
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'productId' })
  product: Product;

  @Column('uuid')
  productId: string;

  @Column({
    type: 'enum',
    enum: ProductLocale,
  })
  locale: ProductLocale;

  @Column()
  name: string;

  @Column()
  slug: string;

  @Column({ type: 'text' })
  shortDescription: string;

  @Column({ type: 'text' })
  description: string;

  @Column({ type: 'jsonb', default: {} })
  specifications: Record<string, string>;

  @Column({ type: 'jsonb', default: [] })
  applications: string[];

  @Column({ type: 'jsonb', default: [] })
  features: string[];

  @Column({ type: 'varchar', nullable: true })
  seoTitle: string | null;

  @Column({ type: 'text', nullable: true })
  seoDescription: string | null;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}