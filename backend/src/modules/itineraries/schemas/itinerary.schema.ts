import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';

export type ItineraryDocument = HydratedDocument<Itinerary>;

export const BUDGET_CATEGORIES = [
  'food',
  'accommodation',
  'in_city_transport',
  'activities',
] as const;

export type BudgetCategory = (typeof BUDGET_CATEGORIES)[number];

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
export class ItineraryBudgetEntry {
  @Prop({ required: true, trim: true, maxlength: 100 })
  name: string;

  @Prop({
    required: true,
    type: String,
    enum: BUDGET_CATEGORIES,
  })
  category: BudgetCategory;

  @Prop({ required: true, type: Number, min: 0 })
  amount: number;

  @Prop({ required: true, type: String, uppercase: true, minlength: 3, maxlength: 3 })
  currency: string;
}
export const ItineraryBudgetEntrySchema =
  SchemaFactory.createForClass(ItineraryBudgetEntry);

export const TRANSPORT_MODES = [
  'flight',
  'train',
  'bus',
  'car',
  'ferry',
  'other',
] as const;

export type TransportMode = (typeof TRANSPORT_MODES)[number];

@Schema({ _id: true })
export class ItineraryTransportEntry {
  @Prop({ required: true, type: String, enum: TRANSPORT_MODES })
  mode: TransportMode;

  @Prop({ required: true, trim: true, maxlength: 100 })
  fromCity: string;

  @Prop({ required: true, trim: true, maxlength: 100 })
  toCity: string;

  @Prop({ required: true, type: Number, min: 0 })
  amount: number;

  @Prop({
    required: true,
    type: String,
    uppercase: true,
    minlength: 3,
    maxlength: 3,
  })
  currency: string;
}

export const ItineraryTransportEntrySchema =
  SchemaFactory.createForClass(ItineraryTransportEntry);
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

  @Prop({ type: [ItineraryBudgetEntrySchema], default: [] })
  budgets: ItineraryBudgetEntry[];
  @Prop({ type: [ItineraryTransportEntrySchema], default: [] })
  transports: ItineraryTransportEntry[];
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
