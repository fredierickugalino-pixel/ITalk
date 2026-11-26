import { IsIn } from 'class-validator';

export class UpdateStatusDto {
  @IsIn(['delivered', 'read']) status!: 'delivered' | 'read';
}
