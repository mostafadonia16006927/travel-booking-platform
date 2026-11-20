import { ApiProperty } from '@nestjs/swagger';
import { IsEnum, IsString, Matches } from 'class-validator';
import { DATE_REGEX } from '../utils/date.util';

export class CreateAvailabilityDto {
  @ApiProperty({ example: '2026-12-01', description: 'First night (YYYY-MM-DD)' })
  @IsString() @Matches(DATE_REGEX, { message: 'startDate must be in YYYY-MM-DD format' })
  startDate: string;

  @ApiProperty({ example: '2027-03-01', description: 'Check-out day, exclusive (YYYY-MM-DD)' })
  @IsString() @Matches(DATE_REGEX, { message: 'endDate must be in YYYY-MM-DD format' })
  endDate: string;
}

export enum AvailabilityOperation {
  BLOCK = 'BLOCK', // block a date range for the room
  UNBLOCK = 'UNBLOCK', // remove a blocked range (exact start/end)
  REMOVE_AVAILABLE = 'REMOVE_AVAILABLE', // remove a bookable range (exact start/end)
}

export class UpdateAvailabilityDto extends CreateAvailabilityDto {
  @ApiProperty({ enum: AvailabilityOperation })
  @IsEnum(AvailabilityOperation)
  operation: AvailabilityOperation;
}