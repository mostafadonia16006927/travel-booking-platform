import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';

export type UserRole =
  | 'traveler'
  | 'admin'
  | 'hotel_moderator'
  | 'airline_moderator';

export type UserStatus = 'active' | 'suspended' | 'deactivated';

export type SupportedCurrency = 'EGP' | 'USD' | 'EUR' | 'GBP' | 'SAR' | 'AED';

export type UserDocument = HydratedDocument<User>;

@Schema({ timestamps: true, collection: 'users' })
export class User {
  @Prop({ required: true, trim: true, maxlength: 100 })
  name: string;

  @Prop({ required: true, unique: true, lowercase: true, trim: true, index: true })
  email: string;

  // salted hash — never the raw password (GEN-13)
  @Prop({ required: true, select: false })
  passwordHash: string;

  @Prop({
    required: true,
    enum: ['traveler', 'admin', 'hotel_moderator', 'airline_moderator'],
    default: 'traveler',
  })
  role: UserRole;

  @Prop({ type: String, default: null })
  providerId: string | null; // hotelId or airlineId for moderators

  @Prop({
    required: true,
    enum: ['active', 'suspended', 'deactivated'],
    default: 'active',
  })
  status: UserStatus;

  @Prop({ type: String, default: null })
  phone: string | null;

  @Prop({
    required: true,
    enum: ['EGP', 'USD', 'EUR', 'GBP', 'SAR', 'AED'],
    default: 'EGP',
  })
  preferredCurrency: SupportedCurrency;

  // ACC-13 / ACC-07a: forced password change on first login
  @Prop({ default: false })
  mustChangePassword: boolean;

  // ACC-05: lockout after 5 failed attempts for 15 minutes
  @Prop({ default: 0 })
  failedLoginAttempts: number;

  @Prop({ type: Date, default: null })
  lockedUntil: Date | null;

  // ACC-01: terms & privacy consent
  @Prop({ required: true })
  termsAcceptedAt: Date;

  @Prop({ type: Date, default: null })
  lastLoginAt: Date | null;
}

export const UserSchema = SchemaFactory.createForClass(User);