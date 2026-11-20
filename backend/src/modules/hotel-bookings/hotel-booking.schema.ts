
import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import {
  HydratedDocument,
  Schema as MongooseSchema,
  Types,
} from 'mongoose';

export type HotelBookingDocument = HydratedDocument<HotelBooking>;

export enum HotelBookingStatus {
  PendingPayment = 'Pending Payment',
  Confirmed = 'Confirmed',
  Completed = 'Completed',
  Cancelled = 'Cancelled',
  Expired = 'Expired',
}

@Schema({ _id: false })
export class BookedRoom {
  @Prop({
    type: MongooseSchema.Types.ObjectId,
    required: true,
    ref: 'Room',
  })
  roomId: Types.ObjectId;

  @Prop({ required: true, min: 0 })
  pricePerNight: number;

  @Prop({ required: true, min: 0 })
  adults: number;

  @Prop({
    type: [Number],
    default: [],
    validate: {
      validator: (ages: number[]) =>
        ages.every((age) =>
          Number.isInteger(age) && age >= 0 && age <= 17,
        ),
      message: 'Child ages must be whole numbers between 0 and 17.',
    },
  })
  childrenAges: number[];

  @Prop({ required: true, min: 1 })
  maxOccupancy: number;

  @Prop({ required: true, min: 0 })
  totalPrice: number;
}

export const BookedRoomSchema =
  SchemaFactory.createForClass(BookedRoom);

@Schema({
  timestamps: true,
  collection: 'hotelbookings',
})
export class HotelBooking {
  @Prop({
    type: MongooseSchema.Types.ObjectId,
    required: true,
    ref: 'User',
    index: true,
  })
  userId: Types.ObjectId;

  @Prop({
    type: MongooseSchema.Types.ObjectId,
    required: true,
    ref: 'Hotel',
    index: true,
  })
  hotelId: Types.ObjectId;

  @Prop({
    type: [BookedRoomSchema],
    required: true,
    validate: {
      validator: (rooms: BookedRoom[]) => rooms.length > 0,
      message: 'A reservation must contain at least one room.',
    },
  })
  rooms: BookedRoom[];

  @Prop({ required: true })
  checkIn: Date;

  @Prop({ required: true })
  checkOut: Date;

  @Prop({ required: true, min: 1 })
  numberOfNights: number;

  @Prop({ required: true, min: 0 })
  totalPrice: number;

  @Prop({
    type: String,
    enum: Object.values(HotelBookingStatus),
    default: HotelBookingStatus.PendingPayment,
    required: true,
    index: true,
  })
  status: HotelBookingStatus;

  @Prop({ type: Date, required: true })
  holdExpiresAt: Date;

  @Prop({ type: String, default: null })
  reference: string | null;

  @Prop({ type: Number, default: null })
  refundAmount: number | null;
}

export const HotelBookingSchema =
  SchemaFactory.createForClass(HotelBooking);

HotelBookingSchema.pre('validate', function () {
  if (
    this.checkIn instanceof Date &&
    this.checkOut instanceof Date &&
    this.checkOut <= this.checkIn
  ) {
    this.invalidate(
      'checkOut',
      'Check-out must be later than check-in.',
    );
  }
});

HotelBookingSchema.index({ userId: 1, createdAt: -1 });
HotelBookingSchema.index({ hotelId: 1, checkIn: 1, checkOut: 1 });

HotelBookingSchema.index(
  { reference: 1 },
  {
    unique: true,
    partialFilterExpression: {
      reference: { $type: 'string' },
    },
  },
);
