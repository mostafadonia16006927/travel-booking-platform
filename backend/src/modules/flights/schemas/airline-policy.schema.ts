import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';

export type AirlinePolicyDocument = HydratedDocument<AirlinePolicy>;

@Schema({ _id: false })
export class CancellationTier {
  @Prop({ required: true, min: 0 }) hoursBeforeDeparture: number;
  @Prop({ required: true, min: 0, max: 100 }) refundPercent: number;
}
const CancellationTierSchema = SchemaFactory.createForClass(CancellationTier);

@Schema({ timestamps: true })
export class AirlinePolicy {
  @Prop({ type: Types.ObjectId, ref: 'Airline', required: true, unique: true, index: true }) airlineId: Types.ObjectId;
  @Prop({ type: [CancellationTierSchema], default: [] }) cancellationTiers: CancellationTier[];
  @Prop({ default: 0, min: 0 }) cancellationFee: number;
  @Prop({ default: 1, min: 0 }) standardCheckedBaggagePieces: number;
  @Prop({ default: 23, min: 0 }) standardCheckedBaggageWeightKg: number;
  @Prop({ default: '' }) terms: string;
  @Prop({ default: true }) allowCancellation: boolean;
}

export const AirlinePolicySchema = SchemaFactory.createForClass(AirlinePolicy);
