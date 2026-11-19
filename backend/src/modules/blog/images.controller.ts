import {
  Controller,
  Delete,
  Get,
  Header,
  HttpCode,
  Injectable,
  Param,
  Post,
  StreamableFile,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import {
  ApiBody,
  ApiConsumes,
  ApiCookieAuth,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import type { Types } from 'mongoose';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import type { JwtPayload } from '../../common/types/jwt-payload.type';
import { BlogIdPipe } from './blog-id.pipe';
import { BlogImageService } from './blog-image.service';
import type { BlogUpload } from './blog-image.service';
import { BLOG_IMAGE_MAX_BYTES } from './schemas/blog-image.schema';

@Injectable()
class OptionalBlogViewerGuard extends JwtAuthGuard {
  override handleRequest<TUser>(_error: unknown, user: TUser) {
    return user;
  }
}

@ApiTags('Blog')
@Controller('posts/:id/images')
export class ImagesController {
  constructor(private readonly images: BlogImageService) {}

  @Post()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('traveler')
  @ApiCookieAuth()
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      required: ['image'],
      properties: { image: { type: 'string', format: 'binary' } },
    },
  })
  @ApiOperation({
    summary: 'Attach a JPG or PNG to an owned post (BLG-10, GEN-08)',
  })
  @UseInterceptors(
    FileInterceptor('image', {
      limits: { files: 1, fileSize: BLOG_IMAGE_MAX_BYTES + 1, fields: 0 },
    }),
  )
  upload(
    @CurrentUser() user: JwtPayload,
    @Param('id', BlogIdPipe) id: Types.ObjectId,
    @UploadedFile() file?: BlogUpload,
  ) {
    return this.images.add(id, user.sub, file);
  }

  @Delete(':imageId')
  @HttpCode(204)
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('traveler')
  @ApiCookieAuth()
  @ApiOperation({ summary: 'Remove an image from an owned post (BLG-10)' })
  remove(
    @CurrentUser() user: JwtPayload,
    @Param('id', BlogIdPipe) id: Types.ObjectId,
    @Param('imageId', BlogIdPipe) imageId: Types.ObjectId,
  ) {
    return this.images.remove(id, imageId, user.sub);
  }

  @Get(':imageId')
  @UseGuards(OptionalBlogViewerGuard)
  @Header('Cache-Control', 'private, no-store')
  @Header('X-Content-Type-Options', 'nosniff')
  @ApiOperation({
    summary: 'Read a post image under the parent post visibility rules',
  })
  async read(
    @CurrentUser() viewer: JwtPayload | undefined,
    @Param('id', BlogIdPipe) id: Types.ObjectId,
    @Param('imageId', BlogIdPipe) imageId: Types.ObjectId,
  ) {
    const image = await this.images.read(id, imageId, viewer);
    return new StreamableFile(image.data, { type: image.contentType });
  }
}
