import { IsBoolean, IsOptional, IsString, MaxLength, MinLength, IsUrl } from 'class-validator';

export class CreateAirlineDto {
  @IsString() @MinLength(2) @MaxLength(120) name: string;
  @IsString() @MinLength(2) @MaxLength(3) code: string;
  @IsString() @MinLength(2) @MaxLength(100) country: string;
  @IsOptional() @IsString() @MaxLength(1000) description?: string;
  @IsOptional() @IsUrl() logoUrl?: string;
}

export class UpdateAirlineDto {
  @IsOptional() @IsString() @MinLength(2) @MaxLength(120) name?: string;
  @IsOptional() @IsString() @MinLength(2) @MaxLength(3) code?: string;
  @IsOptional() @IsString() @MinLength(2) @MaxLength(100) country?: string;
  @IsOptional() @IsString() @MaxLength(1000) description?: string;
  @IsOptional() @IsUrl() logoUrl?: string;
  @IsOptional() @IsBoolean() isActive?: boolean;
}
