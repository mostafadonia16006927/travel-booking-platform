import { Injectable, Logger } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { OnEvent } from '@nestjs/event-emitter';
import {
  Notification,
  NotificationDocument,
} from './schemas/notification.schema';

export interface SendNotificationInput {
  userId: string;
  type: string;
  title: string;
  body: string;
  meta?: Record<string, unknown>;
}

@Injectable()
export class NotificationsService {
  private readonly logger = new Logger(NotificationsService.name);

  constructor(
    @InjectModel(Notification.name)
    private notifModel: Model<NotificationDocument>,
  ) {}

  async send(input: SendNotificationInput) {
    try {
      return await this.notifModel.create({
        userId: input.userId,
        type: input.type,
        title: input.title,
        body: input.body,
        meta: input.meta ?? {},
      });
    } catch (err) {
      this.logger.error(`Failed to send notification: ${err}`);
      return null;
    }
  }

  async listForUser(userId: string, page = 1, limit = 10) {
    const skip = (page - 1) * limit;
    const [items, total, unread] = await Promise.all([
      this.notifModel
        .find({ userId })
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .exec(),
      this.notifModel.countDocuments({ userId }).exec(),
      this.notifModel.countDocuments({ userId, read: false }).exec(),
    ]);
    return { items, total, unread, page, limit, totalPages: Math.ceil(total / limit) };
  }

  async markRead(userId: string, notificationId: string) {
    return this.notifModel
      .findOneAndUpdate(
        { _id: notificationId, userId },
        { read: true, readAt: new Date() },
        { new: true },
      )
      .exec();
  }

  async markAllRead(userId: string) {
    return this.notifModel
      .updateMany(
        { userId, read: false },
        { read: true, readAt: new Date() },
      )
      .exec();
  }

  // ── Event listeners (loose coupling: any module can emit, we listen) ──

  @OnEvent('user.suspended')
  async onUserSuspended(payload: { userId: string; reason?: string }) {
    await this.send({
      userId: payload.userId,
      type: 'account_suspended',
      title: 'Account suspended',
      body: payload.reason ?? 'Your account has been suspended by an administrator.',
    });
  }

  @OnEvent('user.reactivated')
  async onUserReactivated(payload: { userId: string }) {
    await this.send({
      userId: payload.userId,
      type: 'account_reactivated',
      title: 'Account reactivated',
      body: 'Your account has been reactivated. You can log in again.',
    });
  }

  // FIX: This method was broken
  async findAllForUser(userId: string) {
    return this.notifModel.find({ userId }).sort({ createdAt: -1 }).exec();
  }
}