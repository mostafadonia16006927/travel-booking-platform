import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';

export type RoomDocument = HydratedDocument<Room>;

/** One individually bookable unit (HTL-03). */
@Schema({ timestamps: true })
export class Room {
  @Prop({ type: Types.ObjectId, ref: 'Hotel', required: true, index: true }) hotelId: Types.ObjectId;
  /** Room number or name, unique inside one hotel. */
  @Prop({ required: true, trim: true }) name: string;
  @Prop({ required: true, trim: true }) type: string;
  @Prop({ required: true, min: 1 }) beds: number;
  @Prop({ required: true, min: 1 }) maxOccupancy: number;
  @Prop({ required: true, min: 0.01 }) pricePerNight: number;
  /** Deactivated rooms are excluded from search (HTL-06). */
  @Prop({ default: true }) isActive: boolean;
}

export const RoomSchema = SchemaFactory.createForClass(Room);
RoomSchema.index({ hotelId: 1, name: 1 }, { unique: true });