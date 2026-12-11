import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { FlightBookingsService } from './flight-bookings.service';
import { FlightBookingsController } from './flight-bookings.controller';
import {
  FlightBooking,
  FlightBookingSchema,
} from './schemas/flight-booking.schema';
import { Passenger, PassengerSchema } from './schemas/passenger.schema';
import { Flight, FlightSchema } from '../flights/schemas/flight.schema';
import { Cabin, CabinSchema } from '../flights/schemas/cabin.schema';
import { FlightsModule } from '../flights/flights.module';
import { PaymentsModule } from '../payments/payments.module';
import { NotificationsModule } from '../notifications/notifications.module';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: FlightBooking.name, schema: FlightBookingSchema },
      { name: Passenger.name, schema: PassengerSchema },
      { name: Flight.name, schema: FlightSchema },
      { name: Cabin.name, schema: CabinSchema },
    ]),FlightsModule,PaymentsModule,NotificationsModule
  ],
  controllers: [FlightBookingsController],
  providers: [FlightBookingsService],
  exports: [FlightBookingsService, MongooseModule],
})
export class FlightBookingsModule {}