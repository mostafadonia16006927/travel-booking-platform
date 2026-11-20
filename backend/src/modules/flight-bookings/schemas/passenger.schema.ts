import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';

export enum PassengerType { ADULT = 'ADULT', CHILD = 'CHILD', INFANT = 'INFANT' }

@Schema({ _id: false })
export class Passenger {
  @Prop({ required: true, trim: true }) fullName: string;
  @Prop({ required: true }) dateOfBirth: Date;
  @Prop({ required: true, trim: true }) passportNumber: string;
  @Prop({ required: true, enum: PassengerType }) type: PassengerType;
  @Prop({ default: 0, min: 0 }) extraBags: number;
  @Prop({ default: 0, min: 0 }) extraBagWeightKg: number;
}
export const PassengerSchema = SchemaFactory.createForClass(Passenger);