import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Types } from 'mongoose';

@Schema({ timestamps: false })
export class PolicyAcceptance {
  @Prop({ type: String, required: true, index: true }) 
  bookingId: string;

  @Prop({ required: true, enum: ['flight', 'hotel'] }) 
  bookingType: string;

  @Prop({ type: Types.ObjectId, ref: 'User', required: true }) 
  userId: Types.ObjectId;

  @Prop({ type: Date, default: Date.now, required: true }) 
  acceptedAt: Date;
}

export const PolicyAcceptanceSchema = SchemaFactory.createForClass(PolicyAcceptance);