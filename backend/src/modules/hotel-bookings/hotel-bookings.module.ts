
import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';

import { HotelsModule } from '../hotels/hotels.module';

import {
  HotelBooking,
  HotelBookingSchema,
} from './schemas/hotel-booking.schema';

import {
  RoomNightLock,
  RoomNightLockSchema,
} from './schemas/room-night-lock.schema';

import { HotelBookingsController } from './hotel-bookings.controller';
import { HotelBookingsService } from './hotel-bookings.service';
import { HotelBookingExpirationService } from './hotel-booking-expiration.service';

@Module({
  imports: [
    HotelsModule,
    MongooseModule.forFeature([
      {
        name: HotelBooking.name,
        schema: HotelBookingSchema,
      },
      {
        name: RoomNightLock.name,
        schema: RoomNightLockSchema,
      },
    ]),
  ],
  controllers: [HotelBookingsController],
  providers: [
    HotelBookingsService,
    HotelBookingExpirationService,
  ],
  exports: [HotelBookingsService],
})
export class HotelBookingsModule {}
