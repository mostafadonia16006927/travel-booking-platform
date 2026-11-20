import {
  Controller,
  Post,
  Body,
} from '@nestjs/common';
import { FlightBookingsService } from './flight-bookings.service';
import { CreateFlightBookingDto } from './dto/create-flight-booking.dto';

@Controller('flight-bookings')
export class FlightBookingsController {
  constructor(
    private readonly flightBookingsService: FlightBookingsService,
  ) {}

  @Post('summary')
  createBookingSummary(@Body() dto: CreateFlightBookingDto) {
    // We are passing a dummy flight object so the code compiles.
    // You will replace this with a real database lookup later.
    const dummyFlight = {
      _id: '123',
      flightNumber: 'MS123',
      departureAirport: 'CAI',
      arrivalAirport: 'DXB',
      departureDate: new Date(),
      arrivalDate: new Date(),
      status: 'Scheduled',
      cabins: [
        {
          category: 'economy', // Make sure the DTO sends 'economy'
          price: 5000,
          freeBaggageAllowance: 1,
          maxBaggageWeightKg: 23,
          extraBagPrice: 500,
          maxExtraBagsPerPassenger: 2,
        }
      ],
    };

    // We pass the dummyFlight, the cabin category, and the dto
    return this.flightBookingsService.createBookingSummary(
      dummyFlight, 
      'economy', 
      dto
    );
  }
}