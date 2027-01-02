import { Transform } from 'class-transformer';
import {
  IsISO8601,
  IsOptional,
  IsString,
  MaxLength,
  MinLength,
} from 'class-validator';
import { trimString } from '../../common/transforms.js';

export class CreateWorkoutDto {
  @Transform(trimString)
  @IsString()
  @MinLength(1)
  @MaxLength(100)
  name!: string;

  @Transform(trimString)
  @IsString()
  @MinLength(1)
  @MaxLength(50)
  workoutType!: string;

  @IsISO8601({ strict: true })
  workoutDate!: string;

  @IsOptional()
  @IsString()
  @MaxLength(1000)
  notes?: string | null;
}
