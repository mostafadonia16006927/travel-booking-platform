import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsIn, IsInt, IsNumber, IsOptional, IsString, Matches, Max, Min } from 'class-validator';
import { DATE_REGEX } from '../utils/date.util';

const DATE_MSG = 'must be in YYYY-MM-DD format';

export class SearchHotelsDto {
  @ApiPropertyOptional({ example: 'Cairo', description: 'City OR country is required' })
  @IsOptional() @IsString()
  city?: string;

  @ApiPropertyOptional({ example: 'Egypt' })
  @IsOptional() @IsString()
  country?: string;

  @ApiProperty({ example: '2026-12-20' })
  @IsString() @Matches(DATE_REGEX, { message: `checkIn ${DATE_MSG}` })
  checkIn: string;

  @ApiProperty({ example: '2026-12-23' })
  @IsString() @Matches(DATE_REGEX, { message: `checkOut ${DATE_MSG}` })
  checkOut: string;

  @ApiPropertyOptional({ default: 1, minimum: 1 })
  @IsOptional() @Type(() => Number) @IsInt() @Min(1)
  guests?: number;

  @ApiPropertyOptional({ default: 1, minimum: 1 })
  @IsOptional() @Type(() => Number) @IsInt() @Min(1)
  rooms?: number;

  @ApiPropertyOptional({ description: 'Inclusive minimum price per night (cheapest qualifying room)' })
  @IsOptional() @Type(() => Number) @IsNumber() @Min(0)
  minPrice?: number;

  @ApiPropertyOptional({ description: 'Inclusive maximum price per night (cheapest qualifying room)' })
  @IsOptional() @Type(() => Number) @IsNumber() @Min(0)
  maxPrice?: number;

  @ApiPropertyOptional({ minimum: 1, maximum: 5, description: 'Minimum average rating; unrated hotels are excluded' })
  @IsOptional() @Type(() => Number) @IsNumber() @Min(1) @Max(5)
  minRating?: number;

  @ApiPropertyOptional({ enum: ['price', 'rating'], default: 'price' })
  @IsOptional() @IsIn(['price', 'rating'])
  sortBy?: 'price' | 'rating';

  @ApiPropertyOptional({ enum: ['asc', 'desc'], description: 'Default: asc for price, desc for rating' })
  @IsOptional() @IsIn(['asc', 'desc'])
  order?: 'asc' | 'desc';

  @ApiPropertyOptional({ default: 1, minimum: 1, description: 'Page size is fixed at 10' })
  @IsOptional() @Type(() => Number) @IsInt() @Min(1)
  page?: number;
}

export class HotelDetailsQueryDto {
  @ApiPropertyOptional({ example: '2026-12-20', description: 'Provide with checkOut to also get available rooms' })
  @IsOptional() @IsString() @Matches(DATE_REGEX, { message: `checkIn ${DATE_MSG}` })
  checkIn?: string;

  @ApiPropertyOptional({ example: '2026-12-23' })
  @IsOptional() @IsString() @Matches(DATE_REGEX, { message: `checkOut ${DATE_MSG}` })
  checkOut?: string;
}

export class AvailableRoomsQueryDto {
  @ApiProperty({ example: '2026-12-20' })
  @IsString() @Matches(DATE_REGEX, { message: `checkIn ${DATE_MSG}` })
  checkIn: string;

  @ApiProperty({ example: '2026-12-23' })
  @IsString() @Matches(DATE_REGEX, { message: `checkOut ${DATE_MSG}` })
  checkOut: string;
}

export class RoomStatusQueryDto {
  @ApiProperty({ example: '2026-12-01' })
  @IsString() @Matches(DATE_REGEX, { message: `from ${DATE_MSG}` })
  from: string;

  @ApiProperty({ example: '2026-12-31' })
  @IsString() @Matches(DATE_REGEX, { message: `to ${DATE_MSG}` })
  to: string;
}

export class PageQueryDto {
  @ApiPropertyOptional({ default: 1, minimum: 1 })
  @IsOptional() @Type(() => Number) @IsInt() @Min(1)
  page?: number;
}