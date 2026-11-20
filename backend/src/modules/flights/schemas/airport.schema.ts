import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';

export type AirportDocument = HydratedDocument<Airport>;

@Schema({ timestamps: true })
export class Airport {
  @Prop({ required: true, trim: true, uppercase: true, maxlength: 3, unique: true, index: true }) code: string;
  @Prop({ required: true, trim: true }) name: string;
  @Prop({ required: true, trim: true, index: true }) city: string;
  @Prop({ required: true, trim: true, index: true }) country: string;
  /** IANA time zone, e.g. Africa/Cairo, used to interpret requested local travel dates. */
  @Prop({ required: true, trim: true }) timeZone: string;
  @Prop({ default: true, index: true }) isActive: boolean;
}

export const AirportSchema = SchemaFactory.createForClass(Airport);
