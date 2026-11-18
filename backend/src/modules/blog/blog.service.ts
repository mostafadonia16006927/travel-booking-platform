import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { CreateBlogPostDto } from './dto/create-blog-post.dto';
import { BlogPost } from './schemas/blog-post.schema';

@Injectable()
export class BlogService {
  constructor(
    @InjectModel(BlogPost.name) private readonly posts: Model<BlogPost>,
  ) {}

  createPost(authorId: string, dto: CreateBlogPostDto) {
    return this.posts.create({
      authorId,
      title: dto.title,
      body: dto.body,
      status: dto.status,
      tags: dto.tags,
    });
  }
}
