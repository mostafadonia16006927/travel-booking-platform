import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Types } from 'mongoose';

export enum PaymentStatus {
  PENDING = 'PENDING',
  SUCCEEDED = 'SUCCEEDED',
  FAILED = 'FAILED',
  CANCELLED = 'CANCELLED',
}

@Schema({ timestamps: true })
export class Payment {
  @Prop({ type: Types.ObjectId, required: true, index: true }) bookingId: Types.ObjectId;
  @Prop({ required: true, enum: ['flight', 'hotel'] }) bookingType: string;
  @Prop({ type: Types.ObjectId, ref: 'User', required: true }) userId: Types.ObjectId;
  @Prop({ required: true, unique: true }) stripePaymentIntentId: string;
  @Prop({ required: true, min: 0 }) amount: number;
  @Prop({ required: true, uppercase: true }) currency: string;
  @Prop({ required: true, enum: PaymentStatus, default: PaymentStatus.PENDING }) status: PaymentStatus;
}
export const PaymentSchema = SchemaFactory.createForClass(Payment);