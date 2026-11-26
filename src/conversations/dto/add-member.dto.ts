import { IsString, Matches } from 'class-validator';

export class AddMemberDto {
  @IsString() @Matches(/^[0-9a-f-]{36}$/i) userId!: string;
}
