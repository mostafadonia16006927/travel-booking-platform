import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';

export type AirlineDocument = HydratedDocument<Airline>;

@Schema({ timestamps: true })
export class Airline {
  @Prop({ required: true, trim: true, maxlength: 120 }) name: string;
  @Prop({ required: true, trim: true, uppercase: true, maxlength: 3, unique: true, index: true }) code: string;
  @Prop({ required: true, trim: true }) country: string;
  @Prop({ trim: true, default: '' }) description: string;
  @Prop({ trim: true, default: '' }) logoUrl: string;
  @Prop({ default: true, index: true }) isActive: boolean;
}

export const AirlineSchema = SchemaFactory.createForClass(Airline);
