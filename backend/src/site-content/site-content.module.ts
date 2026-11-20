
import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";

import {
  SiteContent,
} from "./entities/site-content.entity.js";

import {
  SiteContentController,
} from "./site-content.controller.js";

import {
  SiteContentService,
} from "./site-content.service.js";

@Module({
  imports: [
    TypeOrmModule.forFeature([SiteContent]),
  ],
  controllers: [
    SiteContentController,
  ],
  providers: [
    SiteContentService,
  ],
  exports: [
    SiteContentService,
  ],
})
export class SiteContentModule {}
