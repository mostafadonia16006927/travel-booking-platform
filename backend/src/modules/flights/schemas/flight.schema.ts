import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';

export type FlightDocument = HydratedDocument<Flight>;
export type FlightStatus = 'scheduled' | 'cancelled';

@Schema({ timestamps: true })
export class Flight {
  @Prop({ type: Types.ObjectId, ref: 'Airline', required: true, index: true }) airlineId: Types.ObjectId;
  @Prop({ required: true, trim: true, uppercase: true, index: true }) flightNumber: string;
  @Prop({ type: Types.ObjectId, ref: 'Airport', required: true, index: true }) departureAirportId: Types.ObjectId;
  @Prop({ type: Types.ObjectId, ref: 'Airport', required: true, index: true }) arrivalAirportId: Types.ObjectId;
  /** Stored as UTC instants. Search dates are interpreted using the origin airport's IANA zone. */
  @Prop({ required: true, type: Date, index: true }) departureAt: Date;
  @Prop({ required: true, type: Date }) arrivalAt: Date;
  @Prop({ required: true, min: 0, max: 8, default: 0 }) stops: number;
  @Prop({ enum: ['scheduled', 'cancelled'], default: 'scheduled', index: true }) status: FlightStatus;
  @Prop({ trim: true, default: '' }) aircraft: string;
  @Prop({ default: true, index: true }) isActive: boolean;
}

export const FlightSchema = SchemaFactory.createForClass(Flight);
FlightSchema.index({ airlineId: 1, flightNumber: 1, departureAt: 1 }, { unique: true });
FlightSchema.index({ departureAirportId: 1, arrivalAirportId: 1, departureAt: 1, status: 1 });
