import {
  Body,
  Controller,
  Delete,
  HttpCode,
  Param,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import { ApiCookieAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import type { Types } from 'mongoose';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import type { JwtPayload } from '../../common/types/jwt-payload.type';
import { BlogIdPipe } from './blog-id.pipe';
import { BlogInteractionsService } from './blog-interactions.service';
import { BlogCommentDto } from './dto/blog-comment.dto';

@ApiTags('Blog')
@ApiCookieAuth()
@Controller()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('traveler')
export class CommentsController {
  constructor(private readonly interactions: BlogInteractionsService) {}

  @Post('posts/:id/comments')
  @ApiOperation({ summary: 'Comment on a published post (BLG-05)' })
  add(
    @CurrentUser() user: JwtPayload,
    @Param('id', BlogIdPipe) id: Types.ObjectId,
    @Body() dto: BlogCommentDto,
  ) {
    return this.interactions.addComment(id, user.sub, dto.body);
  }

  @Patch('comments/:id')
  @ApiOperation({ summary: 'Edit my comment (BLG-07)' })
  edit(
    @CurrentUser() user: JwtPayload,
    @Param('id', BlogIdPipe) id: Types.ObjectId,
    @Body() dto: BlogCommentDto,
  ) {
    return this.interactions.editComment(id, user.sub, dto.body);
  }

  @Delete('comments/:id')
  @HttpCode(204)
  @ApiOperation({ summary: 'Delete my comment (BLG-07)' })
  remove(
    @CurrentUser() user: JwtPayload,
    @Param('id', BlogIdPipe) id: Types.ObjectId,
  ) {
    return this.interactions.deleteComment(id, user.sub);
  }
}
