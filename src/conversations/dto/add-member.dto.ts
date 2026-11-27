import { IsString, Length } from 'class-validator';

export class AddMemberDto {
  @IsString() @Length(1, 36) userId!: string;
}
