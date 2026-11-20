import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Types } from 'mongoose';
import { BookingStatus } from '../enums/booking-status.enum';
import { Passenger, PassengerSchema } from './passenger.schema';

@Schema({ _id: false })
export class Segment {
  @Prop({ type: Types.ObjectId, ref: 'Flight', required: true }) flightId: Types.ObjectId;
  @Prop({ type: Types.ObjectId, ref: 'Airline', required: true }) airlineId: Types.ObjectId;
  @Prop({ required: true, enum: ['OUTBOUND', 'RETURN'] }) direction: string;
  @Prop({ required: true }) cabin: string;
  @Prop({ required: true, min: 0 }) farePerSeat: number;   // price agreed at booking time
  @Prop({ required: true }) departureUtc: Date;            // snapshot, handy for cancel checks
}
export const SegmentSchema = SchemaFactory.createForClass(Segment);

@Schema({ timestamps: true })
export class FlightBooking {
  @Prop({ type: Types.ObjectId, ref: 'User', required: true, index: true }) userId: Types.ObjectId;
  @Prop({ type: [SegmentSchema], required: true }) segments: Segment[];
  @Prop({ type: [PassengerSchema], required: true }) passengers: Passenger[];
  @Prop({ required: true, min: 0 }) baggageFee: number;
  @Prop({ required: true, min: 0 }) totalAmount: number;
  @Prop({ required: true, enum: BookingStatus, default: BookingStatus.PENDING_PAYMENT, index: true })
  status: BookingStatus;
  @Prop({ unique: true, sparse: true }) reference?: string;   // only set on confirmation
  @Prop({ index: true }) holdExpiresAt?: Date;
  @Prop() policiesAcceptedAt?: Date;
  @Prop({ type: Types.ObjectId, ref: 'Payment' }) paymentId?: Types.ObjectId;
  @Prop({ type: Types.ObjectId, ref: 'Refund' }) refundId?: Types.ObjectId;
}
export const FlightBookingSchema = SchemaFactory.createForClass(FlightBooking);