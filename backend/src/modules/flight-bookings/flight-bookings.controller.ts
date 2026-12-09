import { Controller, Post, Body, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { FlightBookingsService } from './flight-bookings.service';
import { CreateFlightBookingDto } from './dto/create-flight-booking.dto';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import type { JwtPayload } from '../../common/types/jwt-payload.type';

@ApiTags('Flight Bookings')
@ApiBearerAuth('access-token')
@UseGuards(JwtAuthGuard)
@Controller('flight-bookings')
export class FlightBookingsController {
  constructor(private readonly flightBookingsService: FlightBookingsService) {}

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
}