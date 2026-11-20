
import {
  Body,
  Controller,
  Get,
  Param,
  Post,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiCookieAuth,
  ApiCreatedResponse,
  ApiForbiddenResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';

import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import type { JwtPayload } from '../../common/types/jwt-payload.type';

import { CreateHotelBookingDto } from './dto/create-hotel-booking.dto';
import { HotelBookingsService } from './hotel-bookings.service';

@ApiTags('Hotel Bookings')
@ApiCookieAuth()
@Controller('hotel-bookings')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('traveler')
export class HotelBookingsController {
  constructor(
    private readonly hotelBookingsService: HotelBookingsService,
  ) {}

  @Post()
  @ApiOperation({
    summary: 'Create a hotel reservation and hold rooms for 10 minutes (HTL-16, HTL-18)',
  })
  @ApiCreatedResponse({
    description: 'The reservation was created and rooms are held pending payment.',
  })
  @ApiBadRequestResponse({
    description: 'Invalid dates, guests, or room selection.',
  })
  @ApiUnauthorizedResponse()
  @ApiForbiddenResponse()
  createBooking(
    @CurrentUser() user: JwtPayload,
    @Body() dto: CreateHotelBookingDto,
  ) {
    return this.hotelBookingsService.createBooking(
      user.sub,
      dto,
    );
  }

  @Get()
  @ApiOperation({
    summary: 'View the current user hotel reservations (HTL-20)',
  })
  @ApiOkResponse({
    description: 'Returns bookings grouped into upcoming, past, cancelled and pending payment.',
  })
  findMyBookings(@CurrentUser() user: JwtPayload) {
    return this.hotelBookingsService.findMyBookings(user.sub);
  }

  @Get(':id')
  @ApiOperation({
    summary: 'View details of one hotel reservation (HTL-20)',
  })
  @ApiOkResponse()
  @ApiNotFoundResponse()
  findMyBookingById(
    @CurrentUser() user: JwtPayload,
    @Param('id') bookingId: string,
  ) {
    return this.hotelBookingsService.findMyBookingById(
      user.sub,
      bookingId,
    );
  }

  @Post(':id/cancel')
  @ApiOperation({
    summary: 'Cancel a confirmed hotel reservation (HTL-21)',
  })
  @ApiOkResponse({
    description: 'The booking is cancelled and its refund amount is calculated.',
  })
  @ApiBadRequestResponse()
  @ApiNotFoundResponse()
  cancelBooking(
    @CurrentUser() user: JwtPayload,
    @Param('id') bookingId: string,
  ) {
    return this.hotelBookingsService.cancelBooking(
      user.sub,
      bookingId,
    );
  }
}
