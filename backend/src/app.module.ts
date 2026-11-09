import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { MongooseModule } from '@nestjs/mongoose';
import { EventEmitterModule } from '@nestjs/event-emitter';
import { validate } from './config/env.validation';
import { UsersModule } from './modules/users/users.module';
import { AuthModule } from './modules/auth/auth.module';
import { AdminModule } from './modules/admin/admin.module';
import { AuditModule } from './modules/audit/audit.module';
import { NotificationsModule } from './modules/notifications/notifications.module';
import { ExchangeRatesModule } from './modules/exchange-rates/exchange-rates.module';
import { ScheduleModule } from '@nestjs/schedule';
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

    // ── Feature modules ──
    AuthModule,
    UsersModule,           // ← uncommented, inside imports
    AdminModule,
    // FlightsModule,
    // FlightBookingsModule,
    // HotelsModule,
    // HotelBookingsModule,
    // PaymentsModule,
    // ItinerariesModule,
    // BlogModule,
    NotificationsModule,
    // ReportsModule,
    AuditModule,
    ExchangeRatesModule,
    ScheduleModule.forRoot(),
    // UploadsModule,
  ],
})
export class AppModule {}