import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Types } from 'mongoose';

export enum RefundStatus {
  PENDING = 'PENDING',
  REFUNDED = 'REFUNDED',
  FAILED = 'FAILED',
}

@Schema({ timestamps: true })
export class Refund {
  @Prop({ type: Types.ObjectId, required: true, index: true }) bookingId: Types.ObjectId;
  @Prop({ required: true, enum: ['flight', 'hotel'] }) bookingType: string;
  @Prop({ type: Types.ObjectId, ref: 'User', required: true }) userId: Types.ObjectId;
  @Prop({ type: Types.ObjectId, ref: 'Payment' }) paymentId?: Types.ObjectId;
  @Prop({ required: true, min: 0 }) amount: number;
  @Prop() stripeRefundId?: string;
  @Prop({ required: true, enum: RefundStatus, default: RefundStatus.PENDING }) status: RefundStatus;
}
export const RefundSchema = SchemaFactory.createForClass(Refund);