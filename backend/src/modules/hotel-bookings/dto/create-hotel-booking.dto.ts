
import { Type } from 'class-transformer';
import {
  ArrayMinSize,
  IsArray,
  IsDateString,
  IsInt,
  IsMongoId,
  IsOptional,
  Max,
  Min,
  ValidateNested,
} from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class BookedRoomDto {
  @ApiProperty({
    example: '672a12345678901234567890',
  })
  @IsMongoId()
  roomId: string;

  @ApiProperty({ example: 2 })
  @IsInt()
  @Min(0)
  adults: number;

  @ApiProperty({
    example: [8, 12],
    required: false,
    type: [Number],
  })
  @IsOptional()
  @IsArray()
  @IsInt({ each: true })
  @Min(0, { each: true })
  @Max(17, { each: true })
  childrenAges?: number[];
}

export class CreateHotelBookingDto {
  @ApiProperty({
    example: '672a12345678901234567890',
  })
  @IsMongoId()
  hotelId: string;

  @ApiProperty({ example: '2026-12-20' })
  @IsDateString()
  checkIn: string;

  @ApiProperty({ example: '2026-12-25' })
  @IsDateString()
  checkOut: string;

  @ApiProperty({ type: [BookedRoomDto] })
  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @Type(() => BookedRoomDto)
  rooms: BookedRoomDto[];
}
