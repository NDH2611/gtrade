
import { IsObject } from "class-validator";

export class SaveSiteContentDto {
  @IsObject()
  content: Record<string, unknown>;
}
