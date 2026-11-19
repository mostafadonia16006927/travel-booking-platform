import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Schema as MongooseSchema, Types } from 'mongoose';
import { BlogImageLink, BlogImageLinkSchema } from './blog-image.schema';

export enum BlogPostStatus {
  Draft = 'draft',
  Published = 'published',
}

@Schema({ timestamps: true, collection: 'blog_posts' })
export class BlogPost {
  declare createdAt: Date;
  declare updatedAt: Date;

  @Prop({ type: MongooseSchema.Types.ObjectId, required: true, ref: 'User' })
  authorId: Types.ObjectId;

  @Prop({ required: true, trim: true })
  title: string;

  @Prop({ required: true, trim: true })
  body: string;

  @Prop({ type: String, enum: BlogPostStatus, required: true })
  status: BlogPostStatus;

  @Prop({ type: [String], default: [] })
  tags: string[];

  @Prop({ type: [BlogImageLinkSchema], default: [] })
  images: BlogImageLink[];

  @Prop({ default: false })
  hidden: boolean;

  @Prop({ default: 0, select: false })
  interactionVersion: number;
}

export const BlogPostSchema = SchemaFactory.createForClass(BlogPost);
BlogPostSchema.index({ authorId: 1, createdAt: -1 });
BlogPostSchema.index({ status: 1, createdAt: -1 });
