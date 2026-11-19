import { IsBoolean, IsOptional, IsString, MaxLength, MinLength } from 'class-validator';

export class CreateAirportDto {
  @IsString() @MinLength(3) @MaxLength(3) code: string;
  @IsString() @MinLength(2) @MaxLength(160) name: string;
  @IsString() @MinLength(2) @MaxLength(100) city: string;
  @IsString() @MinLength(2) @MaxLength(100) country: string;
  @IsString() @MinLength(3) @MaxLength(100) timeZone: string;
}

export class UpdateAirportDto {
  @IsOptional() @IsString() @MinLength(2) @MaxLength(160) name?: string;
  @IsOptional() @IsString() @MinLength(2) @MaxLength(100) city?: string;
  @IsOptional() @IsString() @MinLength(2) @MaxLength(100) country?: string;
  @IsOptional() @IsString() @MinLength(3) @MaxLength(100) timeZone?: string;
  @IsOptional() @IsBoolean() isActive?: boolean;
}
