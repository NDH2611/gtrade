
import { IsUUID } from "class-validator";

export class RestoreSiteContentDto {
  @IsUUID()
  versionId: string;
}
