import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsInt, IsNotEmpty, IsNumber, IsPositive, IsString, Min } from 'class-validator';

export class CreateRoomDto {
  @ApiProperty({ example: '101', description: 'Room number or name, unique within the hotel' })
  @IsString() @IsNotEmpty()
  name: string;

  @ApiProperty({ example: 'Double' })
  @IsString() @IsNotEmpty()
  type: string;

  @ApiProperty({ minimum: 1, example: 2 })
  @Type(() => Number) @IsInt() @Min(1)
  beds: number;

  @ApiProperty({ minimum: 1, example: 3 })
  @Type(() => Number) @IsInt() @Min(1)
  maxOccupancy: number;

  @ApiProperty({ example: 1500, description: 'Price per night, must be > 0' })
  @Type(() => Number) @IsNumber() @IsPositive()
  pricePerNight: number;
}