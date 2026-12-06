
import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';

import {
  HotelBooking,
  HotelBookingDocument,
  HotelBookingStatus,
} from './schemas/hotel-booking.schema';

import {
  RoomNightLock,
  RoomNightLockDocument,
} from './schemas/room-night-lock.schema';

@Injectable()
export class HotelBookingExpirationService {
  private readonly logger = new Logger(
    HotelBookingExpirationService.name,
  );

  constructor(
    @InjectModel(HotelBooking.name)
    private readonly hotelBookingModel: Model<HotelBookingDocument>,

    @InjectModel(RoomNightLock.name)
    private readonly roomNightLockModel: Model<RoomNightLockDocument>,
  ) {}

  @Cron(CronExpression.EVERY_MINUTE)
  async expirePendingBookings(): Promise<void> {
    const now = new Date();

    const expiredCandidates = await this.hotelBookingModel
      .find({
        status: HotelBookingStatus.PendingPayment,
        holdExpiresAt: { $lte: now },
      })
      .select('_id')
      .exec();

    for (const candidate of expiredCandidates) {
      // Only expire a booking if it is still pending and its hold has ended.
      // This prevents overwriting a booking confirmed by a payment webhook.
      const expiredBooking = await this.hotelBookingModel
        .findOneAndUpdate(
          {
            _id: candidate._id,
            status: HotelBookingStatus.PendingPayment,
            holdExpiresAt: { $lte: now },
          },
          {
            $set: {
              status: HotelBookingStatus.Expired,
            },
          },
          {
            new: true,
          },
        )
        .select('_id')
        .exec();

      // If another process confirmed or changed the booking, leave its locks alone.
      if (!expiredBooking) {
        continue;
      }

      await this.roomNightLockModel
        .deleteMany({
          bookingId: expiredBooking._id,
        })
        .exec();

      this.logger.log(
        `Expired hotel booking ${expiredBooking._id} and released its room locks.`,
      );
    }
  }
}
