
import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import {
  HydratedDocument,
  Schema as MongooseSchema,
  Types,
} from 'mongoose';

export type ReportDocument = HydratedDocument<Report>;

export enum ReportContentType {
  Post = 'post',
  Comment = 'comment',
  Review = 'review',
  Itinerary = 'itinerary',
}

export enum ReportStatus {
  Open = 'open',
  Dismissed = 'dismissed',
  Hidden = 'hidden',
  Deleted = 'deleted',
}

@Schema({
  timestamps: true,
  collection: 'reports',
})
export class Report {
  @Prop({
    type: MongooseSchema.Types.ObjectId,
    required: true,
    ref: 'User',
  })
  reporterId: Types.ObjectId;

  @Prop({
    type: String,
    enum: Object.values(ReportContentType),
    required: true,
  })
  contentType: ReportContentType;

  @Prop({
    type: MongooseSchema.Types.ObjectId,
    required: true,
  })
  contentId: Types.ObjectId;

  @Prop({
    type: String,
    required: true,
    trim: true,
    maxlength: 1000,
  })
  reason: string;

  @Prop({
    type: String,
    enum: Object.values(ReportStatus),
    default: ReportStatus.Open,
    required: true,
  })
  status: ReportStatus;

  @Prop({
    type: MongooseSchema.Types.ObjectId,
    ref: 'User',
    default: null,
  })
  resolvedBy: Types.ObjectId | null;

  @Prop({ type: Date, default: null })
  resolvedAt: Date | null;
}

export const ReportSchema =
  SchemaFactory.createForClass(Report);

ReportSchema.index(
  {
    reporterId: 1,
    contentType: 1,
    contentId: 1,
  },
  { unique: true },
);

ReportSchema.index({
  status: 1,
  createdAt: -1,
});
