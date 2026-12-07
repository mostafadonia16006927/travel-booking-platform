import { Body, Controller, Get, Param, Patch, Post, Query, UseGuards } from '@nestjs/common';
import { ApiOperation, ApiTags, ApiBearerAuth } from '@nestjs/swagger';
import { CreateAirlineDto, UpdateAirlineDto } from './dto/airline.dto';
import {  CurrentUser, JwtAuthGuard, ROLE, Roles, RolesGuard } from './flights.integration';
import { FlightsService } from './flights.service';
import { UpdatePolicyDto } from './dto/flight.dto';
import { ParseFlightObjectIdPipe } from './utils/object-id.pipe';
import type { AuthUser } from './flights.integration';
@ApiBearerAuth('access-token')

@ApiTags('Airlines')
@Controller('airlines')
export class AirlinesController {
  constructor(private readonly flights: FlightsService) {}

  @Post()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(ROLE.ADMIN)
  @ApiOperation({ summary: 'FLT-01: Administrator creates an airline profile' })
  create(@Body() dto: CreateAirlineDto) { return this.flights.createAirline(dto); }

  @Get()
  @ApiOperation({ summary: 'FLT-01: List active airlines' })
  list(@Query('q') q?: string) { return this.flights.listAirlines(q); }

  @Get(':id/flights')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(ROLE.AIRLINE_MODERATOR, ROLE.ADMIN)
  @ApiOperation({ summary: 'FLT-03: Assigned moderator lists its airline flights' })
  listFlights(@Param('id', ParseFlightObjectIdPipe) id: string, @Query('page') page: number, @Query('limit') limit: number, @CurrentUser() user: AuthUser) {
    return this.flights.listAirlineFlights(id, user, page, limit);
  }

  @Get(':id')
  @ApiOperation({ summary: 'FLT-01: Get an airline profile and policies' })
  get(@Param('id', ParseFlightObjectIdPipe) id: string) { return this.flights.getAirline(id); }

  @Patch(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(ROLE.AIRLINE_MODERATOR, ROLE.ADMIN)
  @ApiOperation({ summary: 'FLT-01: Assigned airline moderator updates its airline profile' })
  update(@Param('id', ParseFlightObjectIdPipe) id: string, @Body() dto: UpdateAirlineDto, @CurrentUser() user: AuthUser) { return this.flights.updateAirline(id, dto, user); }

  @Patch(':id/policy')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(ROLE.AIRLINE_MODERATOR, ROLE.ADMIN)
  @ApiOperation({ summary: 'FLT-06: Set airline baggage and cancellation policies' })
  updatePolicy(@Param('id', ParseFlightObjectIdPipe) id: string, @Body() dto: UpdatePolicyDto, @CurrentUser() user: AuthUser) { return this.flights.updatePolicy(id, dto, user); }
}
