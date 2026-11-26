import { IsString, Length, MinLength } from 'class-validator';

export class LoginDto {
  @IsString() @Length(1, 255) identifier!: string;
  @IsString() @MinLength(8) @Length(8, 72) password!: string;
}
