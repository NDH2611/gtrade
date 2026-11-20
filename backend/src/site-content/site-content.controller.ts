
import {
  Body,
  Controller,
  Get,
  Param,
  ParseEnumPipe,
  Post,
  Put,
  Query,
  UseGuards,
} from "@nestjs/common";

import {
  SiteContentService,
} from "./site-content.service.js";

import {
  SiteLocale,
} from "./entities/site-content.entity.js";

import {
  SaveSiteContentDto,
} from "./dto/save-site-content.dto.js";

import {
  RestoreSiteContentDto,
} from "./dto/restore-site-content.dto.js";

import {
  JwtAuthGuard,
} from "../auth/guards/jwt-auth.guard.js";

import {
  RolesGuard,
} from "../auth/guards/roles.guard.js";

import {
  Roles,
} from "../auth/decorators/roles.decorator.js";

import {
  UserRole,
} from "../users/entities/user.entity.js";

@Controller("site-content")
export class SiteContentController {
  constructor(
    private readonly service: SiteContentService,
  ) {}

  @Get("admin/page/:pageKey")
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(
    UserRole.SUPER_ADMIN,
    UserRole.ADMIN,
    UserRole.EDITOR,
  )
  getAdminPage(
    @Param("pageKey") pageKey: string,
    @Query(
      "locale",
      new ParseEnumPipe(SiteLocale, {
        optional: true,
      }),
    )
    locale: SiteLocale = SiteLocale.EN,
  ) {
    return this.service.getAdminPage(
      pageKey,
      locale,
    );
  }

  @Put("admin/:pageKey/:sectionKey/:locale")
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(
    UserRole.SUPER_ADMIN,
    UserRole.ADMIN,
    UserRole.EDITOR,
  )
  saveDraft(
    @Param("pageKey") pageKey: string,
    @Param("sectionKey") sectionKey: string,
    @Param("locale", new ParseEnumPipe(SiteLocale))
    locale: SiteLocale,
    @Body() dto: SaveSiteContentDto,
  ) {
    return this.service.saveDraft(
      pageKey,
      sectionKey,
      locale,
      dto.content,
    );
  }

  @Post(
    "admin/:pageKey/:sectionKey/:locale/publish",
  )
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(
    UserRole.SUPER_ADMIN,
    UserRole.ADMIN,
  )
  publish(
    @Param("pageKey") pageKey: string,
    @Param("sectionKey") sectionKey: string,
    @Param("locale", new ParseEnumPipe(SiteLocale))
    locale: SiteLocale,
  ) {
    return this.service.publish(
      pageKey,
      sectionKey,
      locale,
    );
  }

  @Post(
    "admin/:pageKey/:sectionKey/:locale/unpublish",
  )
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(
    UserRole.SUPER_ADMIN,
    UserRole.ADMIN,
  )
  unpublish(
    @Param("pageKey") pageKey: string,
    @Param("sectionKey") sectionKey: string,
    @Param("locale", new ParseEnumPipe(SiteLocale))
    locale: SiteLocale,
  ) {
    return this.service.unpublish(
      pageKey,
      sectionKey,
      locale,
    );
  }

  @Post(
    "admin/:pageKey/:sectionKey/:locale/restore",
  )
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(
    UserRole.SUPER_ADMIN,
    UserRole.ADMIN,
    UserRole.EDITOR,
  )
  restoreDraft(
    @Param("pageKey") pageKey: string,
    @Param("sectionKey") sectionKey: string,
    @Param("locale", new ParseEnumPipe(SiteLocale))
    locale: SiteLocale,
    @Body() dto: RestoreSiteContentDto,
  ) {
    return this.service.restoreDraft(
      pageKey,
      sectionKey,
      locale,
      dto.versionId,
    );
  }

  @Get(":pageKey")
  getPublished(
    @Param("pageKey") pageKey: string,
    @Query(
      "locale",
      new ParseEnumPipe(SiteLocale, {
        optional: true,
      }),
    )
    locale: SiteLocale = SiteLocale.EN,
  ) {
    if (
      !["home", "about", "markets", "contact", "products", "news", "footer"].includes(
        pageKey,
      )
    ) {
      return {
        pageKey,
        locale,
        sections: {},
      };
    }

    return this.service.getPublishedPage(
      pageKey,
      locale,
    );
  }
}
