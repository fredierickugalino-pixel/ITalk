import { IsString, Length } from 'class-validator';

export class UpdateMessageDto {
  @IsString() @Length(1, 10000) messageContent!: string;
}
