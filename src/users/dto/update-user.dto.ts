import { IsEmail, IsString, Length, Matches, ValidateIf } from 'class-validator';

export class UpdateUserDto {
  @ValidateIf((_, value) => value !== undefined) @IsString() @Length(1, 100) firstname?: string;
  @ValidateIf((_, value) => value !== undefined) @IsString() @Length(1, 100) lastname?: string;
  @ValidateIf((_, value) => value !== undefined) @IsString() @Matches(/^[a-zA-Z0-9_.-]{3,50}$/) username?: string;
  @ValidateIf((_, value) => value !== undefined) @IsEmail() @Length(1, 255) email?: string;
}
