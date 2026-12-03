import { IsMongoId, IsNotEmpty } from 'class-validator';

export class SharePostDto {
  @IsMongoId()
  @IsNotEmpty()
  recipientId: string;
}
