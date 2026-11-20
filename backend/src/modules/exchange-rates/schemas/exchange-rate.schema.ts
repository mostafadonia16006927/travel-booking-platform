import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';

export type ExchangeRateDocument = HydratedDocument<ExchangeRate>;

@Schema({ timestamps: true, collection: 'exchange_rates' })
export class ExchangeRate {
  @Prop({ required: true })
  base: string; // 'USD'

  @Prop({ required: true, type: Object })
  rates: Record<string, number>; // { EGP: 48.5, EUR: 0.92, ... }

  @Prop({ required: true })
  fetchedAt: Date;

  @Prop({ required: true })
  rateDate: string; // 'YYYY-MM-DD' — the day these rates are valid for
}

export const ExchangeRateSchema = SchemaFactory.createForClass(ExchangeRate);
ExchangeRateSchema.index({ rateDate: 1 }, { unique: true });