import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';

export type ItineraryDocument = HydratedDocument<Itinerary>;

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
}

export const ItinerarySchema = SchemaFactory.createForClass(Itinerary);
