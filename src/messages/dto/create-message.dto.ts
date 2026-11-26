import { IsIn, IsInt, IsOptional, IsString, Length, MaxLength, Min } from 'class-validator';

export class CreateMessageDto {
  @IsInt() @Min(1) conversationId!: number;
  @IsString() @Length(1, 10000) messageContent!: string;
  @IsOptional() @IsIn(['text', 'image', 'file']) messageType?: 'text' | 'image' | 'file';
}
