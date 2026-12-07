import { Body, Controller, Get, Param, Patch, Post, Query, UseGuards } from '@nestjs/common';
import { ApiOperation, ApiTags, ApiBearerAuth } from '@nestjs/swagger';
import { CreateAirportDto, UpdateAirportDto } from './dto/airport.dto';
import { SearchAirportsDto } from './dto/flight.dto';
import { JwtAuthGuard, ROLE, Roles, RolesGuard } from './flights.integration';
import { FlightsService } from './flights.service';
import { ParseFlightObjectIdPipe } from './utils/object-id.pipe';
@ApiBearerAuth('access-token')

@ApiTags('Airports')
@Controller('airports')
export class AirportsController {
  constructor(private readonly flights: FlightsService) {}

  @Get()
  @ApiOperation({ summary: 'FLT-02: Search airport reference data by code, name or city' })
  list(@Query() query: SearchAirportsDto) { return this.flights.searchAirports(query.q, query.city, query.limit); }

  @Get(':codeOrId')
  @ApiOperation({ summary: 'FLT-02: Get airport details including its IANA time zone' })
  get(@Param('codeOrId') codeOrId: string) { return this.flights.getAirport(codeOrId); }

  @Post()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(ROLE.ADMIN)
  @ApiOperation({ summary: 'FLT-02: Administrator adds an airport reference record' })
  create(@Body() dto: CreateAirportDto) { return this.flights.createAirport(dto); }

  @Patch(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(ROLE.ADMIN)
  @ApiOperation({ summary: 'FLT-02: Administrator updates airport reference data' })
  update(@Param('id', ParseFlightObjectIdPipe) id: string, @Body() dto: UpdateAirportDto) { return this.flights.updateAirport(id, dto); }
}
