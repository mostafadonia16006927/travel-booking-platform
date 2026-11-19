import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Schema as MongooseSchema, Types } from 'mongoose';
import { BLOG_IMAGES } from '../blog.collections';

export const BLOG_IMAGE_MAX_BYTES = 5 * 1024 * 1024;
export const BLOG_MAX_IMAGES = 5;

@Schema({ collection: BLOG_IMAGES })
export class BlogImage {
  @Prop({ type: MongooseSchema.Types.ObjectId, required: true, index: true })
  postId: Types.ObjectId;

  @Prop({ type: Buffer, required: true })
  data: Buffer;

  @Prop({ required: true, enum: ['image/jpeg', 'image/png'] })
  contentType: string;
}

export const BlogImageSchema = SchemaFactory.createForClass(BlogImage);

@Schema()
export class BlogImageLink {
  declare _id: Types.ObjectId;

  @Prop({ required: true })
  url: string;
}

export const BlogImageLinkSchema = SchemaFactory.createForClass(BlogImageLink);
