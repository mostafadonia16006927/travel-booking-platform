import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';

export type CabinDocument = HydratedDocument<Cabin>;
export type CabinClass = 'economy' | 'premium_economy' | 'business' | 'first';

@Schema({ _id: false })
export class InventoryHold {
  @Prop({ required: true }) holdId: string;
  @Prop({ required: true }) ownerId: string;
  @Prop({ required: true, min: 1 }) quantity: number;
  @Prop({ required: true, type: Date, index: true }) expiresAt: Date;
  @Prop({ enum: ['active', 'released', 'confirmed', 'expired'], default: 'active' }) status: string;
}
export const InventoryHoldSchema = SchemaFactory.createForClass(InventoryHold);

@Schema({ timestamps: true })
export class Cabin {
  @Prop({ type: Types.ObjectId, ref: 'Flight', required: true, index: true }) flightId: Types.ObjectId;
  @Prop({ required: true, enum: ['economy', 'premium_economy', 'business', 'first'] }) cabinClass: CabinClass;
  @Prop({ required: true, min: 1 }) capacity: number;
  @Prop({ default: 0, min: 0 }) heldSeats: number;
  @Prop({ default: 0, min: 0 }) bookedSeats: number;
  @Prop({ required: true, min: 0 }) price: number;
  @Prop({ required: true, trim: true, uppercase: true, minlength: 3, maxlength: 3, default: 'USD' }) currency: string;
  @Prop({ default: 1, min: 0 }) checkedBaggageKg: number;
  @Prop({ default: 0, min: 0 }) carryOnBaggageKg: number;
  @Prop({ type: [{ weightKg: { type: Number, required: true, min: 1 }, price: { type: Number, required: true, min: 0 } }], default: [] }) extraBaggageOptions: Array<{ weightKg: number; price: number }>;
  @Prop({ type: [InventoryHoldSchema], default: [] }) holds: InventoryHold[];
  @Prop({ default: true }) isActive: boolean;
}

export const CabinSchema = SchemaFactory.createForClass(Cabin);
CabinSchema.index({ flightId: 1, cabinClass: 1 }, { unique: true });
CabinSchema.virtual('availableSeats').get(function (this: Cabin) {
  return Math.max(0, this.capacity - this.heldSeats - this.bookedSeats);
});
