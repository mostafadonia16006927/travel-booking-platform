import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';

export type HotelDocument = HydratedDocument<Hotel>;

@Schema({ timestamps: true })
export class Hotel {
  @Prop({ required: true, trim: true }) name: string;
  @Prop({ required: true, trim: true }) address: string;
  @Prop({ required: true, trim: true, index: true }) city: string;
  @Prop({ required: true, trim: true, index: true }) country: string;
  @Prop({ trim: true, default: '' }) description: string;
  /** URLs of uploaded images (max 5, GEN-08). */
  @Prop({ type: [String], default: [] }) photos: string[];
  @Prop({ required: true, min: 1, max: 5 }) starClass: number;
  @Prop({ type: [String], default: [] }) amenities: string[];
  /** false = hidden from search and cannot be booked (admin deactivation, ACC-15). */
  @Prop({ default: true, index: true }) isActive: boolean;
  /** Recalculated by ReviewsService whenever a review is created/edited/deleted. */
  @Prop({ default: 0 }) averageRating: number;
  @Prop({ default: 0 }) ratingsCount: number;
}

export const HotelSchema = SchemaFactory.createForClass(Hotel);
