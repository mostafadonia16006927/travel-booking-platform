
import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { FlightBookingsService } from './flight-bookings.service';
import {
  FlightBooking,
  FlightBookingSchema,
} from './schemas/flight-booking.schema';

import {
  Passenger,
  PassengerSchema,
} from './schemas/passenger.schema';

import {
  PolicyAcceptance,
  PolicyAcceptanceSchema,
} from '../payments/schemas/policy-acceptance.schema';

@Module({
  imports: [
    MongooseModule.forFeature([
      {
        name: FlightBooking.name,
        schema: FlightBookingSchema,
      },
      {
        name: Passenger.name,
        schema: PassengerSchema,
      },
      {
        name: PolicyAcceptance.name,
        schema: PolicyAcceptanceSchema,
      },
    ]),
  ],
  controllers: [],
  providers: [],
  exports: [MongooseModule],
})
export class FlightBookingsModule {}
