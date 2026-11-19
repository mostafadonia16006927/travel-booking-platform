import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';

export type ItineraryDocument = HydratedDocument<Itinerary>;

@Schema({ _id: true })
export class ItineraryActivityImage {
  @Prop({ required: true })
  filename: string;

  @Prop({ required: true })
  url: string;

  @Prop({ required: true })
  mimetype: string;

  @Prop({ required: true, min: 1 })
  size: number;
}
export const ItineraryActivityImageSchema =
  SchemaFactory.createForClass(ItineraryActivityImage);

@Schema({ _id: true })
export class ItineraryActivity {
  @Prop({ required: true, trim: true, maxlength: 100 })
  name: string;

  @Prop({ type: String, trim: true, maxlength: 2000, default: '' })
  description: string;

  @Prop({ type: String, default: null })
  time: string | null;

  @Prop({ type: Number, min: 0, default: null })
  cost: number | null;

  @Prop({ type: String, uppercase: true, maxlength: 3, default: null })
  currency: string | null;

  @Prop({ type: [ItineraryActivityImageSchema], default: [] })
  images: ItineraryActivityImage[];
}
export const ItineraryActivitySchema =
  SchemaFactory.createForClass(ItineraryActivity);

@Schema({ _id: true })
export class ItineraryDay {
  @Prop({ required: true, min: 1, max: 60 })
  dayNumber: number;

  @Prop({ required: true, type: Date })
  date: Date;

  @Prop({ type: String, trim: true, default: null })
  city: string | null;

  @Prop({ type: String, trim: true, maxlength: 2000, default: '' })
  notes: string;

  @Prop({ type: [ItineraryActivitySchema], default: [] })
  activities: ItineraryActivity[];
}
export const ItineraryDaySchema = SchemaFactory.createForClass(ItineraryDay);

@Schema({ timestamps: true })
export class Itinerary {
  @Prop({ type: Types.ObjectId, ref: 'User', required: true, index: true })
  ownerId: Types.ObjectId;

  @Prop({ required: true, trim: true, maxlength: 100 })
  title: string;

  @Prop({ type: [String], required: true })
  countries: string[];

  @Prop({ required: true, type: Date })
  startDate: Date;

  @Prop({
    type: String,
    enum: ['private', 'public'],
    default: 'private',
    index: true,
  })
  visibility: 'private' | 'public';

  @Prop({ type: Types.ObjectId, ref: 'User', default: null })
  originalAuthorId: Types.ObjectId | null;

  @Prop({ type: [ItineraryDaySchema], default: [] })
  days: ItineraryDay[];
}
export const ItinerarySchema = SchemaFactory.createForClass(Itinerary);
