import { Transform } from 'class-transformer';
import {
  IsEmail,
  IsString,
  IsTimeZone,
  MaxLength,
  MinLength,
  ValidateIf,
} from 'class-validator';
import {
  normalizeEmail,
  trimString,
} from '../../common/transforms.js';

export class UpdateUserDto {
  @Transform(trimString)
  @ValidateIf((_object, value) => value !== undefined)
  @IsString()
  @MinLength(1)
  @MaxLength(128)
  name?: string;

  @Transform(normalizeEmail)
  @ValidateIf((_object, value) => value !== undefined)
  @IsEmail()
  @MaxLength(254)
  email?: string;

  @Transform(trimString)
  @ValidateIf((_object, value) => value !== undefined)
  @IsString()
  @MaxLength(100)
  @IsTimeZone()
  timezone?: string;
}
