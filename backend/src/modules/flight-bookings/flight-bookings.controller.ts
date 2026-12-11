import { Controller, Post, Body, UseGuards, Get, Param } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { FlightBookingsService } from './flight-bookings.service';
import { CreateFlightBookingDto } from './dto/create-flight-booking.dto';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import type { JwtPayload } from '../../common/types/jwt-payload.type';
import { FlightInventoryService } from '../flights/flight-inventory.service';

@ApiTags('Flight Bookings')
@ApiBearerAuth('access-token')
@UseGuards(JwtAuthGuard)
@Controller('flight-bookings')
export class FlightBookingsController {
  constructor(private readonly flightBookingsService: FlightBookingsService,    
  ) {}

    @Post('hold')
  @ApiOperation({ summary: 'Hold flight seats (FLT-22)' })
  holdSeats(
    @Body() body: { flightId: string; cabinClass: string; adults: number; children: number; infants: number },
    @CurrentUser() user: JwtPayload,
  ) {
    const quantity = body.adults + body.children;
    return this.flightBookingsService.holdSeats(body.flightId, body.cabinClass, quantity, user.sub);
  }
    @Get()
  @ApiOperation({ summary: 'View the current user flight reservations (FLT-25)' })
  getMyBookings(@CurrentUser() user: JwtPayload) {
    return this.flightBookingsService.getMyBookings(user.sub);
  }
    @Post(':id/cancel')
  @ApiOperation({ summary: 'Cancel an eligible flight reservation (FLT-26)' })
  cancelBooking(
    @Param('id') id: string,
    @CurrentUser() user: JwtPayload,
  ) {
    return this.flightBookingsService.cancelBooking(id, user.sub);
  }


  @Post('summary')
  @ApiOperation({ summary: 'Calculate flight booking price summary (FLT-19)' })
  getSummary(@Body() dto: CreateFlightBookingDto) {
    return this.flightBookingsService.getBookingSummary(dto);
  }

  @Post()
  @ApiOperation({ summary: 'Create a new flight booking (FLT-21)' })
  createBooking(
    @Body() dto: CreateFlightBookingDto,
    @CurrentUser() user: JwtPayload,
  ) {
    return this.flightBookingsService.createBooking(dto, user.sub);
  }

    @Get('flight/:flightId')
  @ApiOperation({ summary: 'FLT-29: View bookings for a specific flight (Moderator/Admin)' })
  getBookingsForFlight(@Param('flightId') flightId: string) {
    return this.flightBookingsService.getBookingsForFlight(flightId);
  }
}