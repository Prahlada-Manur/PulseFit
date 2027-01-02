import { Transform } from 'class-transformer';
import {
  IsInt,
  IsNumber,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';
import { trimString } from '../../common/transforms.js';

export class AddExerciseDto {
  @Transform(trimString)
  @IsString()
  @MinLength(1)
  @MaxLength(100)
  exerciseName!: string;

  @IsInt()
  @Min(1)
  @Max(100)
  sets!: number;

  @IsInt()
  @Min(1)
  @Max(1000)
  reps!: number;

  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  @Max(99999999.99)
  weight!: number;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  notes?: string | null;
}
