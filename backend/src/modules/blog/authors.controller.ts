import { Controller, Get, Param, Query } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import type { Types } from 'mongoose';
import { BlogAuthorsService } from './blog-authors.service';
import { BlogIdPipe } from './blog-id.pipe';
import { AuthorPageDto } from './dto/blog-query.dto';

@ApiTags('Blog')
@Controller('authors')
export class AuthorsController {
  constructor(private readonly authors: BlogAuthorsService) {}

  @Get(':id')
  @ApiOperation({
    summary: 'Show a public author profile and public content (BLG-12)',
  })
  get(
    @Param('id', BlogIdPipe) id: Types.ObjectId,
    @Query() query: AuthorPageDto,
  ) {
    return this.authors.getPublicProfile(id, query.page, query.itineraryPage);
  }
}
