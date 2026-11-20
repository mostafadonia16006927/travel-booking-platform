import {
  Controller,
  Delete,
  HttpCode,
  Param,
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

@ApiTags('Blog')
@ApiCookieAuth()
@Controller('posts/:id/like')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('traveler')
export class LikesController {
  constructor(private readonly interactions: BlogInteractionsService) {}

  @Post()
  @HttpCode(200)
  @ApiOperation({ summary: 'Like a published post once (BLG-06)' })
  add(
    @CurrentUser() user: JwtPayload,
    @Param('id', BlogIdPipe) id: Types.ObjectId,
  ) {
    return this.interactions.setLike(id, user.sub, true);
  }

  @Delete()
  @ApiOperation({ summary: 'Remove my like from a published post (BLG-06)' })
  remove(
    @CurrentUser() user: JwtPayload,
    @Param('id', BlogIdPipe) id: Types.ObjectId,
  ) {
    return this.interactions.setLike(id, user.sub, false);
  }
}
