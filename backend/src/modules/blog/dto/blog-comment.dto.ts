import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsNotEmpty, IsString, MaxLength } from 'class-validator';

export class BlogCommentDto {
  @ApiProperty({ example: 'Thanks for these recommendations!', maxLength: 500 })
  @Transform(({ obj, key }) =>
    typeof obj[key] === 'string' ? obj[key].trim() : obj[key],
  )
  @IsString()
  @IsNotEmpty()
  @MaxLength(500)
  body: string;
}
