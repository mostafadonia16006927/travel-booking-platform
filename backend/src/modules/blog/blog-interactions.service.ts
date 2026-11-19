import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { ClientSession, Model, Types } from 'mongoose';
import { visiblePost } from './blog.service';
import { BlogPost } from './schemas/blog-post.schema';
import { BlogComment } from './schemas/comment.schema';
import { BlogLike } from './schemas/like.schema';

@Injectable()
export class BlogInteractionsService {
  constructor(
    @InjectModel(BlogPost.name) private readonly posts: Model<BlogPost>,
    @InjectModel(BlogComment.name)
    private readonly comments: Model<BlogComment>,
    @InjectModel(BlogLike.name) private readonly likes: Model<BlogLike>,
  ) {}

  addComment(postId: Types.ObjectId, authorId: string, body: string) {
    return this.posts.db.transaction(async (session) => {
      await this.lockPublishedPost(postId, session);
      return new this.comments({ postId, authorId, body }).save({ session });
    });
  }

  async editComment(id: Types.ObjectId, authorId: string, body: string) {
    const comment = await this.comments
      .findOneAndUpdate(
        { _id: id, authorId },
        { $set: { body } },
        { new: true, runValidators: true },
      )
      .exec();
    if (!comment) await this.missingOrForbiddenComment(id);
    return comment;
  }

  async deleteComment(id: Types.ObjectId, authorId: string): Promise<void> {
    const result = await this.comments.deleteOne({ _id: id, authorId }).exec();
    if (!result.deletedCount) await this.missingOrForbiddenComment(id);
  }

  async setLike(postId: Types.ObjectId, userId: string, liked: boolean) {
    await this.likes.init();
    return this.posts.db.transaction(async (session) => {
      await this.lockPublishedPost(postId, session);
      const filter = { postId, userId: new Types.ObjectId(userId) };
      if (liked) {
        await this.likes
          .updateOne(
            filter,
            { $setOnInsert: filter },
            { session, upsert: true },
          )
          .exec();
      } else {
        await this.likes.deleteOne(filter, { session }).exec();
      }
      const likeCount = await this.likes
        .countDocuments({ postId })
        .session(session)
        .exec();
      return { liked, likeCount };
    });
  }

  private async lockPublishedPost(
    id: Types.ObjectId,
    session: ClientSession,
  ): Promise<void> {
    // Share a write with post edits and deletion so interactions cannot outlive a removed post.
    const result = await this.posts
      .updateOne(
        { _id: id, ...visiblePost },
        { $inc: { interactionVersion: 1 } },
        { session, timestamps: false },
      )
      .exec();
    if (!result.matchedCount)
      throw new NotFoundException('Published post not found');
  }

  private async missingOrForbiddenComment(id: Types.ObjectId): Promise<never> {
    if (!(await this.comments.exists({ _id: id }).exec())) {
      throw new NotFoundException('Comment not found');
    }
    throw new ForbiddenException(
      'Only the comment author can make this change',
    );
  }
}
