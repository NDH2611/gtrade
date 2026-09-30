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

import { News } from './news.entity.js';

export enum NewsLocale {
  VI = 'vi',
  EN = 'en',
}

@Entity('news_translations')
@Unique(['newsId', 'locale'])
@Unique(['locale', 'slug'])
export class NewsTranslation {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ManyToOne(() => News, {
    nullable: false,
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'newsId' })
  news: News;

  @Column('uuid')
  newsId: string;

  @Column({
    type: 'enum',
    enum: NewsLocale,
  })
  locale: NewsLocale;

  @Column()
  title: string;

  @Column()
  slug: string;

  @Column({ type: 'text' })
  excerpt: string;

  @Column({ type: 'text' })
  content: string;

  @Column({ type: 'varchar', nullable: true })
  seoTitle: string | null;

  @Column({ type: 'text', nullable: true })
  seoDescription: string | null;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}