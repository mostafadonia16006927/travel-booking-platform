import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { AirlinesController } from './airlines.controller';
import { AirportsController } from './airports.controller';
import { FlightInventoryService } from './flight-inventory.service';
import { FlightsController } from './flights.controller';
import { FlightsService } from './flights.service';
import { InventoryController } from './inventory.controller';
import { Airline, AirlineSchema } from './schemas/airline.schema';
import { AirlinePolicy, AirlinePolicySchema } from './schemas/airline-policy.schema';
import { Airport, AirportSchema } from './schemas/airport.schema';
import { Cabin, CabinSchema } from './schemas/cabin.schema';
import { Flight, FlightSchema } from './schemas/flight.schema';
import { SeedAirportsService } from './seeds/airports.seed';

@Module({
  imports: [MongooseModule.forFeature([
    { name: Airline.name, schema: AirlineSchema },
    { name: Airport.name, schema: AirportSchema },
    { name: Flight.name, schema: FlightSchema },
    { name: Cabin.name, schema: CabinSchema },
    { name: AirlinePolicy.name, schema: AirlinePolicySchema },
  ])],
  controllers: [AirlinesController, AirportsController, FlightsController, InventoryController],
  providers: [FlightsService, FlightInventoryService,SeedAirportsService],
  exports: [MongooseModule, FlightsService, FlightInventoryService],
})
export class FlightsModule {}
