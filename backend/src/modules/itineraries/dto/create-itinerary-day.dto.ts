import { IsOptional, IsString, MaxLength } from 'class-validator';

export class CreateItineraryDayDto {
  @IsOptional()
  @IsString()
  @MaxLength(150)
  city?: string;

  @IsOptional()
  @IsString()
  @MaxLength(2000)
  notes?: string;
}
