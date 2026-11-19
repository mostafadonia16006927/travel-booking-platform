import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Schema as MongooseSchema, Types } from 'mongoose';
import { BLOG_LIKES } from '../blog.collections';

@Schema({ timestamps: true, collection: BLOG_LIKES })
export class BlogLike {
  @Prop({ type: MongooseSchema.Types.ObjectId, required: true })
  postId: Types.ObjectId;

  @Prop({ type: MongooseSchema.Types.ObjectId, required: true, ref: 'User' })
  userId: Types.ObjectId;
}

export const BlogLikeSchema = SchemaFactory.createForClass(BlogLike);
BlogLikeSchema.index({ postId: 1, userId: 1 }, { unique: true });
