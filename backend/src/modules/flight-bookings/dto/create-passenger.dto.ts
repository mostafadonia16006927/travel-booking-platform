
import {
  IsDateString,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
  MinLength,
  ValidateNested,
  IsInt,
  Min,
  Max,
  IsNumber,
  IsPositive,
  ArrayMaxSize,
  IsArray,
} from 'class-validator';
import { Type } from 'class-transformer';

class ExtraBaggageDto {
  @IsInt()
  @Min(0)
  bags: number;

  @IsOptional()
  @IsNumber()
  @IsPositive()
  weightPerBagKg?: number;
}

export class CreatePassengerDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(150)
  fullName: string;

  @IsDateString()
  dateOfBirth: string;

  @IsString()
  @IsNotEmpty()
  @MinLength(3)
  @MaxLength(30)
  passportOrIdNumber: string;

  @IsOptional()
  @ValidateNested()
  @Type(() => ExtraBaggageDto)
  extraBaggage?: ExtraBaggageDto;
}
