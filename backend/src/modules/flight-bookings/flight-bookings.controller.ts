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
    return this.flightBookingsService.createBookingSummary(dto);
  }
}