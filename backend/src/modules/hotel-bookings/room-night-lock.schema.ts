
import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Schema as MongooseSchema, Types } from 'mongoose';

export type RoomNightLockDocument = HydratedDocument<RoomNightLock>;

/**
 * One lock represents one room reserved for one calendar night.
 *
 * A unique roomId + night index prevents two bookings from
 * claiming the same room for the same night.
 */
@Schema({
  timestamps: true,
  collection: 'hotelroomnightlocks',
})
export class RoomNightLock {
  @Prop({
    type: MongooseSchema.Types.ObjectId,
    required: true,
    ref: 'Room',
  })
  roomId: Types.ObjectId;

  @Prop({ type: Date, required: true })
  night: Date;

  @Prop({
    type: MongooseSchema.Types.ObjectId,
    required: true,
    ref: 'HotelBooking',
  })
  bookingId: Types.ObjectId;

  @Prop({ type: Date, required: true })
  expiresAt: Date;
}

export const RoomNightLockSchema =
  SchemaFactory.createForClass(RoomNightLock);

RoomNightLockSchema.index(
  { roomId: 1, night: 1 },
  { unique: true },
);

RoomNightLockSchema.index({ bookingId: 1 });
