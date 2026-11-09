import { ApiProperty } from '@nestjs/swagger';
import { IsEmail, IsEnum, IsString, MinLength } from 'class-validator';

export class CreateModeratorDto {
  @ApiProperty()
  @IsString()
  @MinLength(1)
  name: string;

  @ApiProperty()
  @IsEmail()
  email: string;

  @ApiProperty({ enum: ['hotel_moderator', 'airline_moderator'] })
  @IsEnum(['hotel_moderator', 'airline_moderator'])
  role: 'hotel_moderator' | 'airline_moderator';

  @ApiProperty({ description: 'ID of the hotel or airline this moderator manages' })
  @IsString()
  providerId: string;

  @ApiProperty({ description: 'Temporary password — moderator must change on first login' })
  @IsString()
  @MinLength(8)
  temporaryPassword: string;
}