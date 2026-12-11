import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Airport, AirportDocument } from '../schemas/airport.schema';

const AIRPORTS_DATA = [
  { code: 'CAI', name: 'Cairo International Airport', city: 'Cairo', country: 'Egypt', timeZone: 'Africa/Cairo' },
  { code: 'DXB', name: 'Dubai International Airport', city: 'Dubai', country: 'UAE', timeZone: 'Asia/Dubai' },
  { code: 'LHR', name: 'Heathrow Airport', city: 'London', country: 'United Kingdom', timeZone: 'Europe/London' },
  { code: 'JFK', name: 'John F. Kennedy International Airport', city: 'New York', country: 'United States', timeZone: 'America/New_York' },
  { code: 'CDG', name: 'Charles de Gaulle Airport', city: 'Paris', country: 'France', timeZone: 'Europe/Paris' },
  { code: 'HND', name: 'Haneda Airport', city: 'Tokyo', country: 'Japan', timeZone: 'Asia/Tokyo' },
  { code: 'RUH', name: 'King Khalid International Airport', city: 'Riyadh', country: 'Saudi Arabia', timeZone: 'Asia/Riyadh' },
  { code: 'FRA', name: 'Frankfurt Airport', city: 'Frankfurt', country: 'Germany', timeZone: 'Europe/Berlin' },
];

@Injectable()
export class SeedAirportsService implements OnModuleInit {
  private readonly logger = new Logger(SeedAirportsService.name);

  constructor(
    @InjectModel(Airport.name) private readonly airportModel: Model<AirportDocument>,
  ) {}

  async onModuleInit() {
    const count = await this.airportModel.countDocuments();
    if (count >= AIRPORTS_DATA.length) {
      this.logger.log(`Airports already seeded (${count} found). Skipping...`);
      return;
    }

    this.logger.log('Seeding airports...');
    for (const airport of AIRPORTS_DATA) {
      await this.airportModel.updateOne(
        { code: airport.code },
        { $setOnInsert: airport },
        { upsert: true },
      );
    }
    this.logger.log(`✅ Seeded ${AIRPORTS_DATA.length} airports successfully.`);
  }
}