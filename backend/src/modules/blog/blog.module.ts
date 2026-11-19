import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { BlogImageService } from './blog-image.service';
import { ImagesController } from './images.controller';
import { BlogImage, BlogImageSchema } from './schemas/blog-image.schema';
import { BlogInteractionsService } from './blog-interactions.service';
import { CommentsController } from './comments.controller';
import { LikesController } from './likes.controller';
import { BlogComment, BlogCommentSchema } from './schemas/comment.schema';
import { BlogLike, BlogLikeSchema } from './schemas/like.schema';
import { BlogService } from './blog.service';
import { TagsController } from './tags.controller';
import { PostsController } from './posts.controller';
import { BlogPost, BlogPostSchema } from './schemas/blog-post.schema';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: BlogPost.name, schema: BlogPostSchema },
      { name: BlogComment.name, schema: BlogCommentSchema },
      { name: BlogLike.name, schema: BlogLikeSchema },
      { name: BlogImage.name, schema: BlogImageSchema },
    ]),
  ],
  controllers: [
    PostsController,
    TagsController,
    CommentsController,
    LikesController,
    ImagesController,
  ],
  providers: [BlogService, BlogInteractionsService, BlogImageService],
})
export class BlogModule {}
