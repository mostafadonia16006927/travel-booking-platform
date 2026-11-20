import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
  PayloadTooLargeException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { QueryFilter, Model, Types } from 'mongoose';
import type { JwtPayload } from '../../common/types/jwt-payload.type';
import { BlogService, visiblePost } from './blog.service';
import {
  BLOG_IMAGE_MAX_BYTES,
  BLOG_MAX_IMAGES,
  BlogImage,
} from './schemas/blog-image.schema';
import { BlogPost } from './schemas/blog-post.schema';

export interface BlogUpload {
  buffer: Buffer;
  mimetype: string;
}

const pngStart = Buffer.from('89504e470d0a1a0a0000000d49484452', 'hex');
const pngEnd = Buffer.from('0000000049454e44ae426082', 'hex');
const jpegStart = Buffer.from('ffd8ff', 'hex');
const jpegEnd = Buffer.from('ffd9', 'hex');

function imageType(file: BlogUpload): string {
  if (!Buffer.isBuffer(file.buffer) || !file.buffer.length) {
    throw new BadRequestException('An image is required');
  }
  const { buffer, mimetype } = file;
  if (buffer.length > BLOG_IMAGE_MAX_BYTES) {
    throw new PayloadTooLargeException('Images must be at most 5 MB');
  }

  if (
    mimetype === 'image/png' &&
    buffer.length >= 45 &&
    buffer.subarray(0, pngStart.length).equals(pngStart) &&
    buffer.subarray(-pngEnd.length).equals(pngEnd)
  )
    return mimetype;
  if (
    mimetype === 'image/jpeg' &&
    buffer.length > 5 &&
    buffer.subarray(0, jpegStart.length).equals(jpegStart) &&
    buffer.subarray(-jpegEnd.length).equals(jpegEnd)
  )
    return mimetype;
  throw new BadRequestException('Only JPG and PNG images are supported');
}

@Injectable()
export class BlogImageService {
  constructor(
    @InjectModel(BlogPost.name) private readonly posts: Model<BlogPost>,
    @InjectModel(BlogImage.name) private readonly images: Model<BlogImage>,
    private readonly blog: BlogService,
  ) {}

  async add(postId: Types.ObjectId, authorId: string, file?: BlogUpload) {
    if (!file) throw new BadRequestException('An image is required');
    const contentType = imageType(file);
    const id = new Types.ObjectId();
    const link = { _id: id, url: `/api/posts/${postId}/images/${id}` };
    await this.posts.db.transaction(async (session) => {
      const result = await this.posts
        .updateOne(
          {
            _id: postId,
            authorId,
            [`images.${BLOG_MAX_IMAGES - 1}`]: { $exists: false },
          },
          { $push: { images: link } },
          { session },
        )
        .exec();
      if (!result.matchedCount) {
        await this.blog.assertPostOwner(postId, authorId, session);
        throw new ConflictException('A post can have at most 5 images');
      }
      await new this.images({
        _id: id,
        postId,
        data: file.buffer,
        contentType,
      }).save({ session });
    });
    return link;
  }

  async remove(
    postId: Types.ObjectId,
    imageId: Types.ObjectId,
    authorId: string,
  ): Promise<void> {
    await this.posts.db.transaction(async (session) => {
      const result = await this.posts
        .updateOne(
          { _id: postId, authorId, 'images._id': imageId },
          { $pull: { images: { _id: imageId } } },
          { session },
        )
        .exec();
      if (!result.matchedCount) {
        await this.blog.assertPostOwner(postId, authorId, session);
        throw new NotFoundException('Image not found');
      }
      await this.images.deleteOne({ _id: imageId, postId }, { session }).exec();
    });
  }

  async read(
    postId: Types.ObjectId,
    imageId: Types.ObjectId,
    viewer?: JwtPayload,
  ) {
    const scopes: QueryFilter<BlogPost>[] = [
      visiblePost,
      ...(viewer ? [{ authorId: viewer.sub }] : []),
    ];
    if (viewer?.role === 'admin') scopes.push({ hidden: true });
    const post = await this.posts
      .exists({ _id: postId, 'images._id': imageId, $or: scopes })
      .exec();
    const image =
      post && (await this.images.findOne({ _id: imageId, postId }).exec());
    if (!image) throw new NotFoundException('Image not found');
    return image;
  }
}
