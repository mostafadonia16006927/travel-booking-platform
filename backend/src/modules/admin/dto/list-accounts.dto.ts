import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsEnum, IsInt, IsOptional, IsString, Min } from 'class-validator';

export class ListAccountsDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  search?: string;

  @ApiPropertyOptional({ enum: ['traveler', 'admin', 'hotel_moderator', 'airline_moderator'] })
  @IsOptional()
  @IsEnum(['traveler', 'admin', 'hotel_moderator', 'airline_moderator'])
  role?: string;

  @ApiPropertyOptional({ enum: ['active', 'suspended', 'deactivated'] })
  @IsOptional()
  @IsEnum(['active', 'suspended', 'deactivated'])
  status?: string;

  @ApiPropertyOptional({ default: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number = 1;

  @ApiPropertyOptional({ default: 10 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  limit?: number = 10;
}