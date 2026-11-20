import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { ClientSession, Model, PipelineStage, Types } from 'mongoose';
import { BLOG_COMMENTS, BLOG_IMAGES, BLOG_LIKES } from './blog.collections';
import { BLOG_PAGE_SIZE, PublicPostsQueryDto } from './dto/blog-query.dto';
import { CreateBlogPostDto } from './dto/create-blog-post.dto';
import { UpdateBlogPostDto } from './dto/update-blog-post.dto';
import { BlogPost, BlogPostStatus } from './schemas/blog-post.schema';

export const visiblePost = {
  status: BlogPostStatus.Published,
  hidden: { $ne: true },
};

const countInteractions: PipelineStage[] = [BLOG_LIKES, BLOG_COMMENTS].flatMap(
  (collection, index): PipelineStage[] => {
    const field = index === 0 ? 'likeCount' : 'commentCount';
    return [
      {
        $lookup: {
          from: collection,
          localField: '_id',
          foreignField: 'postId',
          pipeline: [
            { $match: { hidden: { $ne: true } } },
            { $count: 'total' },
          ],
          as: field,
        },
      },
      { $set: { [field]: { $ifNull: [{ $first: `$${field}.total` }, 0] } } },
    ];
  },
);

const loadAuthor: PipelineStage[] = [
  {
    $lookup: {
      from: 'users',
      localField: 'authorId',
      foreignField: '_id',
      pipeline: [{ $project: { name: 1 } }],
      as: 'author',
    },
  },
  { $set: { author: { $ifNull: [{ $first: '$author' }, null] } } },
];

function literalPattern(text: string): string {
  return text.replace(/[.*+?^\x24{}()|[\]\\]/g, '\\$&');
}

@Injectable()
export class BlogService {
  constructor(
    @InjectModel(BlogPost.name) private readonly posts: Model<BlogPost>,
  ) {}

  async createPost(authorId: string, dto: CreateBlogPostDto) {
    const post = await this.posts.create({
      authorId,
      title: dto.title,
      body: dto.body,
      status: dto.status,
      tags: dto.tags,
    });
    return {
      _id: post._id,
      authorId: post.authorId,
      title: post.title,
      body: post.body,
      status: post.status,
      tags: post.tags,
      createdAt: post.createdAt,
      updatedAt: post.updatedAt,
    };
  }

  listPublic(query: PublicPostsQueryDto, authorId?: Types.ObjectId) {
    const keyword = query.q?.trim();
    const tag = query.tag?.trim();
    const pipeline: PipelineStage[] = [
      {
        $match: {
          ...visiblePost,
          ...(tag && {
            tags: { $regex: `^${literalPattern(tag)}$`, $options: 'i' },
          }),
          ...(authorId && { authorId }),
        },
      },
      ...loadAuthor,
    ];
    if (keyword) {
      const regex = { $regex: literalPattern(keyword), $options: 'i' };
      pipeline.push({
        $match: {
          $or: [{ title: regex }, { tags: regex }, { 'author.name': regex }],
        },
      });
    }
    pipeline.push(...countInteractions);
    if (keyword) {
      pipeline.push({
        $set: { interactionScore: { $add: ['$likeCount', '$commentCount'] } },
      });
    }

    return this.page(
      pipeline,
      keyword
        ? { interactionScore: -1, createdAt: -1, _id: -1 }
        : { createdAt: -1, _id: -1 },
      {
        title: 1,
        author: 1,
        createdAt: 1,
        tags: 1,
        likeCount: 1,
        commentCount: 1,
        excerpt: { $substrCP: ['$body', 0, 160] },
      },
      query.page,
    );
  }

  listMine(authorId: string, page: number) {
    return this.page(
      [
        { $match: { authorId: new Types.ObjectId(authorId) } },
        ...countInteractions,
      ],
      { createdAt: -1, _id: -1 },
      { title: 1, status: 1, createdAt: 1, likeCount: 1, commentCount: 1 },
      page,
    );
  }

  async getPublic(id: Types.ObjectId, commentsPage: number) {
    const [post] = await this.posts
      .aggregate([
        { $match: { _id: id, ...visiblePost } },
        ...loadAuthor,
        ...countInteractions,
        {
          $lookup: {
            from: BLOG_COMMENTS,
            localField: '_id',
            foreignField: 'postId',
            pipeline: [
              { $match: { hidden: { $ne: true } } },
              { $sort: { createdAt: 1, _id: 1 } },
              { $skip: (commentsPage - 1) * BLOG_PAGE_SIZE },
              { $limit: BLOG_PAGE_SIZE },
              {
                $project: { body: 1, authorId: 1, createdAt: 1, updatedAt: 1 },
              },
            ],
            as: 'comments',
          },
        },
        {
          $project: {
            title: 1,
            author: 1,
            body: 1,
            createdAt: 1,
            tags: 1,
            likeCount: 1,
            commentCount: 1,
            comments: 1,
            images: { $ifNull: ['$images', []] },
          },
        },
      ])
      .exec();
    if (!post) throw new NotFoundException('Post not found');
    return { ...post, commentsPage, commentsPageSize: BLOG_PAGE_SIZE };
  }

  async updatePost(id: Types.ObjectId, owner: string, dto: UpdateBlogPostDto) {
    const post = await this.posts
      .findOneAndUpdate(
        { _id: id, authorId: owner },
        { $set: { ...dto } },
        { new: true, runValidators: true },
      )
      .exec();
    if (!post) await this.assertPostOwner(id, owner);
    return post;
  }

  async deletePost(id: Types.ObjectId, owner: string): Promise<void> {
    await this.posts.db.transaction(async (session) => {
      const post = await this.posts
        .findOneAndDelete({ _id: id, authorId: owner }, { session })
        .exec();
      if (!post) {
        await this.assertPostOwner(id, owner, session);
        throw new NotFoundException('Post not found');
      }
      for (const name of [BLOG_COMMENTS, BLOG_LIKES, BLOG_IMAGES]) {
        await this.posts.db
          .collection(name)
          .deleteMany({ postId: id }, { session });
      }
    });
  }

  async assertPostOwner(
    id: Types.ObjectId,
    owner: string,
    session: ClientSession | null = null,
  ): Promise<void> {
    const post = await this.posts
      .findById(id)
      .select('authorId')
      .session(session)
      .exec();
    if (!post) throw new NotFoundException('Post not found');
    if (!post.authorId.equals(owner))
      throw new ForbiddenException('Only the post owner can make this change');
  }

  private async page(
    pipeline: PipelineStage[],
    sort: Record<string, 1 | -1>,
    projection: PipelineStage.Project['$project'],
    page: number,
  ) {
    const [result] = await this.posts
      .aggregate([
        ...pipeline,
        {
          $facet: {
            items: [
              { $sort: sort },
              { $skip: (page - 1) * BLOG_PAGE_SIZE },
              { $limit: BLOG_PAGE_SIZE },
              { $project: projection },
            ],
            count: [{ $count: 'total' }],
          },
        },
      ])
      .exec();
    return {
      items: result.items,
      total: result.count[0]?.total ?? 0,
      page,
      pageSize: BLOG_PAGE_SIZE,
    };
  }
}
