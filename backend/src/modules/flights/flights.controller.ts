import { Body, Controller, Get, Param, Patch, Post, Query, Res, UseGuards } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import type { Response } from 'express';
import { CabinInputDto, CreateFlightDto, SearchFlightsDto, UpdateCabinDto, UpdateFlightDto } from './dto/flight.dto';
import {  CurrentUser, JwtAuthGuard, ROLE, Roles, RolesGuard } from './flights.integration';
import { FlightsService } from './flights.service';
import { ParseFlightObjectIdPipe } from './utils/object-id.pipe';
import type { AuthUser } from './flights.integration';

@ApiTags('Flights')
@Controller('flights')
export class FlightsController {
  constructor(private readonly flights: FlightsService) {}

  @Get('search')
  @ApiOperation({ summary: 'FLT-11, FLT-12, FLT-15, FLT-17: Time-zone aware flight search, filters, sort and pagination' })
  search(@Query() query: SearchFlightsDto) { return this.flights.search(query); }

  @Get('admin/export')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(ROLE.ADMIN)
  @ApiOperation({ summary: 'FLT-29: Administrator exports flight and cabin inventory as CSV' })
  async export(@Query('from') from: string | undefined, @Query('to') to: string | undefined, @Res() response: Response) {
    const csv = await this.flights.exportFlights(from, to);
    response.setHeader('Content-Type', 'text/csv; charset=utf-8');
    response.setHeader('Content-Disposition', 'attachment; filename="flights.csv"');
    response.send(csv);
  }

  @Post()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(ROLE.AIRLINE_MODERATOR, ROLE.ADMIN)
  @ApiOperation({ summary: 'FLT-03, FLT-04, FLT-05: Assigned moderator publishes a flight with cabin inventory' })
  create(@Body() dto: CreateFlightDto, @CurrentUser() user: AuthUser) { return this.flights.createFlight(dto, user); }

  @Get(':id')
  @ApiOperation({ summary: 'FLT-03: Get flight details, cabin fares and applicable airline policy' })
  get(@Param('id', ParseFlightObjectIdPipe) id: string) { return this.flights.getFlight(id); }

  @Patch(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(ROLE.AIRLINE_MODERATOR, ROLE.ADMIN)
  @ApiOperation({ summary: 'FLT-04: Assigned moderator modifies a flight schedule' })
  update(@Param('id', ParseFlightObjectIdPipe) id: string, @Body() dto: UpdateFlightDto, @CurrentUser() user: AuthUser) { return this.flights.updateFlight(id, dto, user); }

  @Post(':id/cabins')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(ROLE.AIRLINE_MODERATOR, ROLE.ADMIN)
  @ApiOperation({ summary: 'FLT-04, FLT-06: Add a cabin class with fares and baggage rules' })
  addCabin(@Param('id', ParseFlightObjectIdPipe) id: string, @Body() dto: CabinInputDto, @CurrentUser() user: AuthUser) {
    return this.flights.addCabin(id, dto, user);
  }

  @Patch(':id/cabins/:cabinId')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(ROLE.AIRLINE_MODERATOR, ROLE.ADMIN)
  @ApiOperation({ summary: 'FLT-04, FLT-06: Assigned moderator changes cabin fare, baggage rules or capacity' })
  updateCabin(@Param('id', ParseFlightObjectIdPipe) id: string, @Param('cabinId', ParseFlightObjectIdPipe) cabinId: string, @Body() dto: UpdateCabinDto, @CurrentUser() user: AuthUser) {
    return this.flights.updateCabin(id, cabinId, dto, user);
  }

  @Patch(':id/cancel')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(ROLE.AIRLINE_MODERATOR, ROLE.ADMIN)
  @ApiOperation({ summary: 'FLT-05: Assigned moderator cancels a flight' })
  cancel(@Param('id', ParseFlightObjectIdPipe) id: string, @CurrentUser() user: AuthUser) { return this.flights.cancelFlight(id, user); }

    @Get(':id/passengers/export')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(ROLE.ADMIN, ROLE.AIRLINE_MODERATOR)
  @ApiOperation({ summary: 'FLT-29: Export passenger list for a specific flight as CSV' })
  async exportPassengers(@Param('id', ParseFlightObjectIdPipe) id: string, @Res() res: Response) {
    const csv = await this.flights.exportPassengers(id);
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', 'attachment; filename="passengers.csv"');
    res.send(csv);
  }
}
