import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectConnection } from '@nestjs/mongoose';
import { Connection, Types } from 'mongoose';
import { BlogService } from './blog.service';
import { BLOG_PAGE_SIZE } from './dto/blog-query.dto';

interface AuthorRecord {
  _id: Types.ObjectId;
  name: string;
  createdAt: Date;
}

@Injectable()
export class BlogAuthorsService {
  constructor(
    @InjectConnection() private readonly connection: Connection,
    private readonly blog: BlogService,
  ) {}

  async getPublicProfile(
    authorId: Types.ObjectId,
    page: number,
    itineraryPage: number,
  ) {
    const author = await this.connection
      .collection<AuthorRecord>('users')
      .findOne({ _id: authorId }, { projection: { name: 1, createdAt: 1 } });
    if (!author) throw new NotFoundException('Author not found');

    const [posts, publicItineraries] = await Promise.all([
      this.blog.listPublic({ page }, authorId),
      this.listPublicItineraries(authorId, itineraryPage),
    ]);
    return {
      _id: author._id,
      name: author.name,
      joinDate: author.createdAt,
      posts,
      publicItineraries,
    };
  }

  private async listPublicItineraries(authorId: Types.ObjectId, page: number) {
    // ITN-20 integration point: confirm the collection and owner/visibility fields with M6.
    const itineraries = this.connection.collection('itineraries');
    const filter = { authorId, visibility: 'public', hidden: { $ne: true } };
    const [items, total] = await Promise.all([
      itineraries
        .find(filter, { projection: { title: 1, createdAt: 1 } })
        .sort({ createdAt: -1, _id: -1 })
        .skip((page - 1) * BLOG_PAGE_SIZE)
        .limit(BLOG_PAGE_SIZE)
        .toArray(),
      itineraries.countDocuments(filter),
    ]);
    return { items, total, page, pageSize: BLOG_PAGE_SIZE };
  }
}
