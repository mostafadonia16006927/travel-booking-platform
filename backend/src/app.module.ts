import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { MongooseModule } from '@nestjs/mongoose';
import { EventEmitterModule } from '@nestjs/event-emitter';
import { validate } from './config/env.validation';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: '.env',
      validate,
    }),

    MongooseModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        uri: config.getOrThrow<string>('MONGODB_URI'),
      }),
    }),

    EventEmitterModule.forRoot(),

    // ── Feature modules (added as each member implements them) ──
    // AuthModule,
    // UsersModule,
    // AdminModule,
    // FlightsModule,
    // FlightBookingsModule,
    // HotelsModule,
    // HotelBookingsModule,
    // PaymentsModule,
    // ItinerariesModule,
    // BlogModule,
    // NotificationsModule,
    // ReportsModule,
    // AuditModule,
    // ExchangeRatesModule,
    // UploadsModule,
  ],
})
export class AppModule {}