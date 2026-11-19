import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsArray, IsInt, IsNumber, Matches, Max, Min, ValidateNested } from 'class-validator';

const TIME_REGEX = /^([01]\d|2[0-3]):[0-5]\d$/;

export class CancellationTierDto {
  @ApiProperty({ minimum: 0, example: 7, description: 'Unique per hotel, integer >= 0' })
  @Type(() => Number) @IsInt() @Min(0)
  daysBeforeCheckIn: number;

  @ApiProperty({ minimum: 0, maximum: 100, example: 50 })
  @Type(() => Number) @IsNumber() @Min(0) @Max(100)
  refundPercent: number;
}

export class UpdatePoliciesDto {
  @ApiProperty({ example: '14:00', description: 'HH:mm, 24-hour' })
  @Matches(TIME_REGEX, { message: 'checkInTime must be HH:mm (24-hour)' })
  checkInTime: string;

  @ApiProperty({ example: '12:00', description: 'HH:mm, 24-hour' })
  @Matches(TIME_REGEX, { message: 'checkOutTime must be HH:mm (24-hour)' })
  checkOutTime: string;

  @ApiProperty({ type: [CancellationTierDto] })
  @IsArray() @ValidateNested({ each: true }) @Type(() => CancellationTierDto)
  cancellationTiers: CancellationTierDto[];
}
