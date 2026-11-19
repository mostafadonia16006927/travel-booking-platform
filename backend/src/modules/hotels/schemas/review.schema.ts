import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';

export type ReviewDocument = HydratedDocument<Review>;

/** One rating (+ optional text) per Completed reservation (HTL-23). */
@Schema({ timestamps: true })
export class Review {
  @Prop({ type: Types.ObjectId, ref: 'Hotel', required: true, index: true }) hotelId: Types.ObjectId;
  @Prop({ type: Types.ObjectId, required: true, index: true }) userId: Types.ObjectId;
  /** The hotel reservation being reviewed. UNIQUE = only one review per reservation. */
  @Prop({ type: Types.ObjectId, required: true, unique: true }) bookingId: Types.ObjectId;
  @Prop({ required: true, min: 1, max: 5 }) rating: number;
  @Prop({ maxlength: 1000, default: '' }) comment: string;
  /** Set by admin moderation (GEN-10). Hidden reviews are not listed publicly or counted. */
  @Prop({ default: false }) isHidden: boolean;
}

export const ReviewSchema = SchemaFactory.createForClass(Review);