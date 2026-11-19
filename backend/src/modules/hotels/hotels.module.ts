import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { AvailabilityService } from './availability.service';
import { HotelsController } from './hotels.controller';
import { HotelsService } from './hotels.service';
import { ReservationsReader } from './reservations.reader';
import { ReviewsController } from './reviews.controller';
import { ReviewsService } from './reviews.service';
import { RoomsController } from './rooms.controller';
import { RoomsService } from './rooms.service';
import { Hotel, HotelSchema } from './schemas/hotel.schema';
import { HotelPolicy, HotelPolicySchema } from './schemas/hotel-policy.schema';
import { Review, ReviewSchema } from './schemas/review.schema';
import { Room, RoomSchema } from './schemas/room.schema';
import { RoomAvailability, RoomAvailabilitySchema } from './schemas/room-availability.schema';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: Hotel.name, schema: HotelSchema },
      { name: Room.name, schema: RoomSchema },
      { name: RoomAvailability.name, schema: RoomAvailabilitySchema },
      { name: HotelPolicy.name, schema: HotelPolicySchema },
      { name: Review.name, schema: ReviewSchema },
    ]),
    // If the leader's JwtAuthGuard needs AuthModule providers, the leader tells you to add:
    // imports: [AuthModule]   (this is the only line you might add here)
  ],
  controllers: [HotelsController, RoomsController, ReviewsController],
  providers: [HotelsService, RoomsService, AvailabilityService, ReviewsService, ReservationsReader],
  // Exported so the leader (admin deactivate, PAY-02) and Member 5 (bookings, refunds) can use them.
  exports: [MongooseModule, HotelsService, AvailabilityService, ReviewsService],
})
export class HotelsModule {}