
import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from "typeorm";

export enum SiteLocale {
  VI = "vi",
  EN = "en",
}

export type SiteContentVersion = {
  id: string;
  content: Record<string, unknown>;
  publishedAt: string;
};

@Entity("site_contents")
@Index(
  "UQ_site_contents_page_section_locale",
  ["pageKey", "sectionKey", "locale"],
  { unique: true },
)
export class SiteContent {
  @PrimaryGeneratedColumn("uuid")
  id: string;

  @Column({
    name: "page_key",
    type: "varchar",
    length: 60,
  })
  pageKey: string;

  @Column({
    name: "section_key",
    type: "varchar",
    length: 60,
  })
  sectionKey: string;

  @Column({
    type: "enum",
    enum: SiteLocale,
    enumName: "site_content_locale_enum",
  })
  locale: SiteLocale;

  @Column({
    type: "jsonb",
    default: () => "'{}'::jsonb",
  })
  draft: Record<string, unknown>;

  @Column({
    type: "jsonb",
    nullable: true,
  })
  published: Record<string, unknown> | null;

  @Column({
    type: "jsonb",
    default: () => "'[]'::jsonb",
  })
  history: SiteContentVersion[];

  @Column({
    name: "published_at",
    type: "timestamptz",
    nullable: true,
  })
  publishedAt: Date | null;

  @CreateDateColumn({
    name: "created_at",
    type: "timestamptz",
  })
  createdAt: Date;

  @UpdateDateColumn({
    name: "updated_at",
    type: "timestamptz",
  })
  updatedAt: Date;
}
