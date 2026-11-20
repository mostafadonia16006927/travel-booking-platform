import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Schema as MongooseSchema, Types } from 'mongoose';
import { BLOG_COMMENTS } from '../blog.collections';

@Schema({ timestamps: true, collection: BLOG_COMMENTS })
export class BlogComment {
  @Prop({ type: MongooseSchema.Types.ObjectId, required: true })
  postId: Types.ObjectId;

  @Prop({ type: MongooseSchema.Types.ObjectId, required: true, ref: 'User' })
  authorId: Types.ObjectId;

  @Prop({ required: true, trim: true, maxlength: 500 })
  body: string;

  @Prop({ default: false })
  hidden: boolean;
}

export const BlogCommentSchema = SchemaFactory.createForClass(BlogComment);
BlogCommentSchema.index({ postId: 1, createdAt: 1, _id: 1 });
