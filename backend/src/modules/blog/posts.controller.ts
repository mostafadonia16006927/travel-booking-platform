import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiCookieAuth,
  ApiCreatedResponse,
  ApiForbiddenResponse,
  ApiOperation,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import type { Types } from 'mongoose';
import { BlogIdPipe } from './blog-id.pipe';
import { BlogPageDto, PublicPostsQueryDto } from './dto/blog-query.dto';
import { UpdateBlogPostDto } from './dto/update-blog-post.dto';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import type { JwtPayload } from '../../common/types/jwt-payload.type';
import { BlogService } from './blog.service';
import { CreateBlogPostDto } from './dto/create-blog-post.dto';

@ApiTags('Blog')
@Controller('posts')
export class PostsController {
  constructor(private readonly blog: BlogService) {}

  @Get()
  @ApiOperation({
    summary: 'Browse or search published posts (BLG-02, BLG-09)',
  })
  list(@Query() query: PublicPostsQueryDto) {
    return this.blog.listPublic(query);
  }

  @Get('mine')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('traveler')
  @ApiCookieAuth()
  @ApiOperation({ summary: 'List my posts, including drafts (BLG-03)' })
  mine(@CurrentUser() user: JwtPayload, @Query() query: BlogPageDto) {
    return this.blog.listMine(user.sub, query.page);
  }

  @Get(':id')
  @ApiOperation({
    summary: 'Read a published post and a page of its comments (BLG-02)',
  })
  detail(
    @Param('id', BlogIdPipe) id: Types.ObjectId,
    @Query() comments: BlogPageDto,
  ) {
    return this.blog.getPublic(id, comments.page);
  }

  @Patch(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('traveler')
  @ApiCookieAuth()
  @ApiOperation({ summary: 'Edit an owned post or its tags (BLG-04, BLG-08)' })
  update(
    @CurrentUser() user: JwtPayload,
    @Param('id', BlogIdPipe) id: Types.ObjectId,
    @Body() dto: UpdateBlogPostDto,
  ) {
    return this.blog.updatePost(id, user.sub, dto);
  }

  @Delete(':id')
  @HttpCode(204)
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('traveler')
  @ApiCookieAuth()
  @ApiOperation({ summary: 'Delete an owned post (BLG-04)' })
  remove(
    @CurrentUser() user: JwtPayload,
    @Param('id', BlogIdPipe) id: Types.ObjectId,
  ) {
    return this.blog.deletePost(id, user.sub);
  }

  @Post()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('traveler')
  @ApiCookieAuth()
  @ApiOperation({ summary: 'Create a draft or published post (BLG-01)' })
  @ApiCreatedResponse({ description: 'The created blog post.' })
  @ApiBadRequestResponse({ description: 'The request body failed validation.' })
  @ApiUnauthorizedResponse({ description: 'No valid login session.' })
  @ApiForbiddenResponse({ description: 'A traveler account is required.' })
  create(@CurrentUser() user: JwtPayload, @Body() dto: CreateBlogPostDto) {
    return this.blog.createPost(user.sub, dto);
  }
}
