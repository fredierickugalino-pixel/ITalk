import { IsOptional, IsString, Length } from 'class-validator';

export class UpdateConversationDto {
  @IsOptional() @IsString() @Length(1, 150) conversationName?: string;
}
