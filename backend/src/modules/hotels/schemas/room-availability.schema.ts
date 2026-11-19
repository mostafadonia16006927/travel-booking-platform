import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';

export type RoomAvailabilityDocument = HydratedDocument<RoomAvailability>;

export enum AvailabilityKind {
  AVAILABLE = 'AVAILABLE', // dates the room can be booked (HTL-04)
  BLOCKED = 'BLOCKED', // dates the moderator blocked (HTL-06)
}

/**
 * A date range for one room. Half-open: [startDate, endDate).
 * endDate is the check-out day, so a range 2026-12-01 -> 2026-12-05 covers 4 nights.
 */
@Schema({ timestamps: true })
export class RoomAvailability {
  @Prop({ type: Types.ObjectId, ref: 'Hotel', required: true, index: true }) hotelId: Types.ObjectId;
  @Prop({ type: Types.ObjectId, ref: 'Room', required: true }) roomId: Types.ObjectId;
  @Prop({ type: String, enum: AvailabilityKind, required: true }) kind: AvailabilityKind;
  @Prop({ type: Date, required: true }) startDate: Date;
  @Prop({ type: Date, required: true }) endDate: Date;
}

export const RoomAvailabilitySchema = SchemaFactory.createForClass(RoomAvailability);
RoomAvailabilitySchema.index({ roomId: 1, startDate: 1, endDate: 1 });