import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsEnum,
  IsNotEmpty,
  IsString,
  MaxLength,
  ValidateIf,
} from 'class-validator';
import { BlogPostStatus } from '../schemas/blog-post.schema';

export class CreateBlogPostDto {
  @ApiProperty({ example: 'A weekend in Ulm' })
  @Transform(({ obj, key }) =>
    typeof obj[key] === 'string' ? obj[key].trim() : obj[key],
  )
  @IsString()
  @IsNotEmpty()
  title: string;

  @ApiProperty({ example: 'We started our trip in the old town.' })
  @Transform(({ obj, key }) =>
    typeof obj[key] === 'string' ? obj[key].trim() : obj[key],
  )
  @IsString()
  @IsNotEmpty()
  body: string;

  @ApiProperty({ enum: BlogPostStatus, example: BlogPostStatus.Draft })
  @IsEnum(BlogPostStatus)
  status: BlogPostStatus;

  @ApiPropertyOptional({
    type: [String],
    maxItems: 5,
    example: ['Ulm', 'weekend trip'],
  })
  @ValidateIf((_post, tags) => tags !== undefined)
  @Transform(({ value }) =>
    Array.isArray(value)
      ? value.map((tag: unknown) =>
          typeof tag === 'string' ? tag.trim() : tag,
        )
      : value,
  )
  @IsArray()
  @ArrayMaxSize(5)
  @IsString({ each: true })
  @IsNotEmpty({ each: true })
  @MaxLength(30, { each: true })
  tags?: string[];
}
