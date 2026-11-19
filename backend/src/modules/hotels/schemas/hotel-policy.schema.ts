import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';

export type HotelPolicyDocument = HydratedDocument<HotelPolicy>;

@Schema({ _id: false })
export class CancellationTier {
  /** Unique per hotel, integer >= 0. */
  @Prop({ required: true, min: 0 }) daysBeforeCheckIn: number;
  /** 0-100. */
  @Prop({ required: true, min: 0, max: 100 }) refundPercent: number;
}
export const CancellationTierSchema = SchemaFactory.createForClass(CancellationTier);

/** Check-in/out times (HTL-09) and cancellation tiers (HTL-10). One document per hotel. */
@Schema({ timestamps: true })
export class HotelPolicy {
  @Prop({ type: Types.ObjectId, ref: 'Hotel', required: true, unique: true }) hotelId: Types.ObjectId;
  @Prop({ default: '14:00' }) checkInTime: string;
  @Prop({ default: '12:00' }) checkOutTime: string;
  @Prop({ type: [CancellationTierSchema], default: [] }) cancellationTiers: CancellationTier[];
}

export const HotelPolicySchema = SchemaFactory.createForClass(HotelPolicy);