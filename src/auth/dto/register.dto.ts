import { IsEmail, IsString, Length, Matches, MinLength } from 'class-validator';

export class RegisterDto {
  @IsString() @Length(1, 100) firstname!: string;
  @IsString() @Length(1, 100) lastname!: string;
  @IsString() @Matches(/^[a-zA-Z0-9_.-]{3,50}$/) username!: string;
  @IsEmail() @Length(1, 255) email!: string;
  @IsString() @MinLength(8) @Length(8, 72) password!: string;
  @IsString() @Length(8, 72) confirmPassword!: string;
}
