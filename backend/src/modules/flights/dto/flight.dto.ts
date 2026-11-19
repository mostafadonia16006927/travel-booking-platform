import { Type } from 'class-transformer';
import { IsArray, IsBoolean, IsDateString, IsEnum, IsInt, IsNumber, IsOptional, IsString, Max, MaxLength, Min, MinLength, ValidateNested } from 'class-validator';

export class ExtraBaggageOptionDto {
  @Type(() => Number) @IsNumber() @Min(1) weightKg: number;
  @Type(() => Number) @IsNumber() @Min(0) price: number;
}

export class CabinInputDto {
  @IsEnum(['economy', 'premium_economy', 'business', 'first']) cabinClass: string;
  @Type(() => Number) @IsInt() @Min(1) capacity: number;
  @Type(() => Number) @IsNumber() @Min(0) price: number;
  @IsOptional() @IsString() @MinLength(3) @MaxLength(3) currency?: string;
  @IsOptional() @Type(() => Number) @IsNumber() @Min(0) checkedBaggageKg?: number;
  @IsOptional() @Type(() => Number) @IsNumber() @Min(0) carryOnBaggageKg?: number;
  @IsOptional() @IsArray() @ValidateNested({ each: true }) @Type(() => ExtraBaggageOptionDto) extraBaggageOptions?: ExtraBaggageOptionDto[];
}

export class CreateFlightDto {
  @IsOptional() @IsString() airlineId?: string;
  @IsString() @MinLength(2) @MaxLength(20) flightNumber: string;
  @IsString() departureAirportId: string;
  @IsString() arrivalAirportId: string;
  @IsDateString() departureAt: string;
  @IsDateString() arrivalAt: string;
  @IsOptional() @Type(() => Number) @IsInt() @Min(0) @Max(8) stops?: number;
  @IsOptional() @IsString() @MaxLength(100) aircraft?: string;
  @IsArray() @ValidateNested({ each: true }) @Type(() => CabinInputDto) cabins: CabinInputDto[];
}

export class UpdateFlightDto {
  @IsOptional() @IsString() @MinLength(2) @MaxLength(20) flightNumber?: string;
  @IsOptional() @IsString() departureAirportId?: string;
  @IsOptional() @IsString() arrivalAirportId?: string;
  @IsOptional() @IsDateString() departureAt?: string;
  @IsOptional() @IsDateString() arrivalAt?: string;
  @IsOptional() @Type(() => Number) @IsInt() @Min(0) @Max(8) stops?: number;
  @IsOptional() @IsString() @MaxLength(100) aircraft?: string;
  @IsOptional() @IsBoolean() isActive?: boolean;
}

export class SearchFlightsDto {
  @IsString() origin: string;
  @IsString() destination: string;
  @IsDateString() departureDate: string;
  @IsOptional() @IsDateString() returnDate?: string;
  @IsOptional() @IsEnum(['economy', 'premium_economy', 'business', 'first']) cabinClass?: string;
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(9) adults?: number;
  @IsOptional() @Type(() => Number) @IsInt() @Min(0) @Max(8) children?: number;
  @IsOptional() @Type(() => Number) @IsInt() @Min(0) @Max(8) infants?: number;
  @IsOptional() @Type(() => Number) @IsNumber() @Min(0) minPrice?: number;
  @IsOptional() @Type(() => Number) @IsNumber() @Min(0) maxPrice?: number;
  @IsOptional() @Type(() => Number) @IsInt() @Min(0) @Max(8) maxStops?: number;
  @IsOptional() @IsString() sortBy?: 'price' | 'duration' | 'departure' | 'arrival';
  @IsOptional() @IsEnum(['asc', 'desc']) order?: 'asc' | 'desc';
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) page?: number;
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(100) limit?: number;
}

export class HoldInventoryDto {
  @IsString() cabinId: string;
  @Type(() => Number) @IsInt() @Min(1) @Max(9) quantity: number;
}

export class UpdatePolicyDto {
  @IsOptional() @IsArray() @ValidateNested({ each: true }) @Type(() => CancellationTierDto) cancellationTiers?: CancellationTierDto[];
  @IsOptional() @Type(() => Number) @IsNumber() @Min(0) cancellationFee?: number;
  @IsOptional() @Type(() => Number) @IsNumber() @Min(0) standardCheckedBaggagePieces?: number;
  @IsOptional() @Type(() => Number) @IsNumber() @Min(0) standardCheckedBaggageWeightKg?: number;
  @IsOptional() @IsString() terms?: string;
  @IsOptional() @IsBoolean() allowCancellation?: boolean;
}

export class CancellationTierDto {
  @Type(() => Number) @IsNumber() @Min(0) hoursBeforeDeparture: number;
  @Type(() => Number) @IsNumber() @Min(0) @Max(100) refundPercent: number;
}

export class SearchAirportsDto {
  @IsOptional() @IsString() q?: string;
  @IsOptional() @IsString() city?: string;
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(100) limit?: number;
}

export class UpdateCabinDto {
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) capacity?: number;
  @IsOptional() @Type(() => Number) @IsNumber() @Min(0) price?: number;
  @IsOptional() @IsString() @MinLength(3) @MaxLength(3) currency?: string;
  @IsOptional() @Type(() => Number) @IsNumber() @Min(0) checkedBaggageKg?: number;
  @IsOptional() @Type(() => Number) @IsNumber() @Min(0) carryOnBaggageKg?: number;
  @IsOptional() @IsArray() @ValidateNested({ each: true }) @Type(() => ExtraBaggageOptionDto) extraBaggageOptions?: ExtraBaggageOptionDto[];
  @IsOptional() @IsBoolean() isActive?: boolean;
}
