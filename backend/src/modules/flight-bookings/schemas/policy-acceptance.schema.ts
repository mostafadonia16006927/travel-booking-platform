import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Types } from 'mongoose';

@Schema({ timestamps: false }) // We will handle the timestamp manually
export class PolicyAcceptance {
  // CHANGED: from Types.ObjectId to String. 
  // Why? Because this ID points to either a Flight Booking OR a Hotel Booking.
  // Mongoose will throw a CastError if the booking ID is a string (like "bk_123") and you forced it to be an ObjectId.
  @Prop({ type: String, required: true, index: true }) 
  bookingId: string;

  // This is correct
  @Prop({ required: true, enum: ['flight', 'hotel'] }) 
  bookingType: string;

  // This is correct. It specifically references the 'User' collection.
  @Prop({ type: Types.ObjectId, ref: 'User', required: true }) 
  userId: Types.ObjectId;

  // ADDED: Explicit acceptedAt field. 
  // Safer than renaming the default Mongoose createdAt timestamp.
  @Prop({ type: Date, default: Date.now, required: true }) 
  acceptedAt: Date;
}

export const PolicyAcceptanceSchema = SchemaFactory.createForClass(PolicyAcceptance);