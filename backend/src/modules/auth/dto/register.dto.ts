import { ApiProperty } from '@nestjs/swagger';
import { IsBoolean, IsEmail, IsString, Matches, MaxLength, MinLength } from 'class-validator';

export class RegisterDto {
  @ApiProperty({ example: 'Mostafa D.' })
  @IsString()
  @MinLength(1)
  @MaxLength(100)
  name: string;

  @ApiProperty({ example: 'user@example.com' })
  @IsEmail()
  email: string;

  @ApiProperty({
    example: 'pass1234',
    description: 'At least 8 chars, at least one letter and one digit',
  })
  @IsString()
  @MinLength(8)
  @Matches(/[A-Za-z]/, { message: 'password must contain at least one letter' })
  @Matches(/[0-9]/, { message: 'password must contain at least one digit' })
  password: string;

  @ApiProperty({ example: true, description: 'Must be true — terms & privacy consent' })
  @IsBoolean()
  termsAccepted: boolean;
}