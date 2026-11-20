import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { ArrayMaxSize, IsArray, IsInt, IsNotEmpty, IsOptional, IsString, Max, MaxLength, Min } from 'class-validator';

export class CreateHotelDto {
  @ApiProperty({ example: 'Nile View Hotel' })
  @IsString() @IsNotEmpty() @MaxLength(120)
  name: string;

  @ApiProperty({ example: '12 Corniche El Nil St' })
  @IsString() @IsNotEmpty() @MaxLength(250)
  address: string;

  @ApiProperty({ example: 'Cairo' })
  @IsString() @IsNotEmpty()
  city: string;

  @ApiProperty({ example: 'Egypt' })
  @IsString() @IsNotEmpty()
  country: string;

  @ApiPropertyOptional({ example: 'A quiet hotel on the Nile.' })
  @IsOptional() @IsString() @MaxLength(3000)
  description?: string;

  @ApiPropertyOptional({ type: [String], description: 'Image URLs, maximum 5' })
  @IsOptional() @IsArray() @ArrayMaxSize(5) @IsString({ each: true })
  photos?: string[];

  @ApiProperty({ minimum: 1, maximum: 5, example: 4 })
  @Type(() => Number) @IsInt() @Min(1) @Max(5)
  starClass: number;

  @ApiPropertyOptional({ type: [String], example: ['WiFi', 'Pool'] })
  @IsOptional() @IsArray() @IsString({ each: true })
  amenities?: string[];
}