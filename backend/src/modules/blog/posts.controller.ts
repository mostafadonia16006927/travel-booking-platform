import { Body, Controller, Post, UseGuards } from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiCookieAuth,
  ApiCreatedResponse,
  ApiForbiddenResponse,
  ApiOperation,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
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
