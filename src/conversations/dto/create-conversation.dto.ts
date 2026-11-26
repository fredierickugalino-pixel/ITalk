import { ArrayMaxSize, ArrayMinSize, IsArray, IsIn, IsOptional, IsString, Length, Matches } from 'class-validator';

export class CreateConversationDto {
  @IsIn(['private', 'group']) conversationType!: 'private' | 'group';
  @IsOptional() @IsString() @Length(1, 150) conversationName?: string;
  @IsArray() @ArrayMinSize(1) @ArrayMaxSize(99) @Matches(/^[0-9a-f-]{36}$/i, { each: true }) memberIds!: string[];
}
