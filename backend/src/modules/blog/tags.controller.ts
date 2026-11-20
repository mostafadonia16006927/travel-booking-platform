import {
  BadRequestException,
  Controller,
  Get,
  Param,
  Query,
} from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { BlogService } from './blog.service';
import { BlogPageDto } from './dto/blog-query.dto';

@ApiTags('Blog')
@Controller('tags')
export class TagsController {
  constructor(private readonly blog: BlogService) {}

  @Get(':tag/posts')
  @ApiOperation({ summary: 'List published posts for an exact tag (BLG-08)' })
  list(@Param('tag') tag: string, @Query() query: BlogPageDto) {
    if (!tag.trim() || [...tag.trim()].length > 30)
      throw new BadRequestException('Invalid tag');
    return this.blog.listPublic({ page: query.page, tag });
  }
}
