import { ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
} from 'class-validator';

export const BLOG_PAGE_SIZE = 10;

export class BlogPageDto {
  @ApiPropertyOptional({ default: 1, minimum: 1 })
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(Math.floor(Number.MAX_SAFE_INTEGER / BLOG_PAGE_SIZE))
  page: number = 1;
}

export class PublicPostsQueryDto extends BlogPageDto {
  @ApiPropertyOptional({ description: 'Match the full tag, ignoring case' })
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  @MaxLength(30)
  tag?: string;

  @ApiPropertyOptional({ description: 'Search title, tags, or author name' })
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  @MaxLength(200)
  q?: string;
}

export class AuthorPageDto extends BlogPageDto {
  @ApiPropertyOptional({ default: 1, minimum: 1 })
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(Math.floor(Number.MAX_SAFE_INTEGER / BLOG_PAGE_SIZE))
  itineraryPage: number = 1;
}
