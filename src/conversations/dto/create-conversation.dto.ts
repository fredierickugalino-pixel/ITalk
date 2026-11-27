import { ArrayMaxSize, ArrayMinSize, IsArray, IsIn, IsOptional, IsString, Length } from 'class-validator';

export class CreateConversationDto {
  @IsIn(['private', 'group']) conversationType!: 'private' | 'group';
  @IsOptional() @IsString() @Length(1, 150) conversationName?: string;
  @IsArray() @ArrayMinSize(1) @ArrayMaxSize(99) @IsString({ each: true }) @Length(1, 36, { each: true }) memberIds!: string[];
}
