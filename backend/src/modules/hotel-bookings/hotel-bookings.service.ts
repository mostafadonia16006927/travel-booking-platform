
import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { randomBytes } from 'crypto';

import { AvailabilityService } from '../hotels/availability.service';
import { HotelsService } from '../hotels/hotels.service';

import { CreateHotelBookingDto } from './dto/create-hotel-booking.dto';
import {
  HotelBooking,
  HotelBookingDocument,
  HotelBookingStatus,
} from './schemas/hotel-booking.schema';
import {
  RoomNightLock,
  RoomNightLockDocument,
} from './schemas/room-night-lock.schema';

const HOLD_DURATION_MS = 10 * 60 * 1000;
const ONE_DAY_MS = 24 * 60 * 60 * 1000;

@Injectable()
export class HotelBookingsService {
  constructor(
    @InjectModel(HotelBooking.name)
    private readonly hotelBookingModel: Model<HotelBookingDocument>,

    @InjectModel(RoomNightLock.name)
    private readonly roomNightLockModel: Model<RoomNightLockDocument>,

    private readonly availabilityService: AvailabilityService,
    private readonly hotelsService: HotelsService,
  ) {}

  private parseAndValidateDates(checkIn: string, checkOut: string) {
    const start = new Date(checkIn);
    const end = new Date(checkOut);

    if (
      Number.isNaN(start.getTime()) ||
      Number.isNaN(end.getTime())
    ) {
      throw new BadRequestException('Invalid booking dates.');
    }

    const startDate = new Date(
      Date.UTC(
        start.getUTCFullYear(),
        start.getUTCMonth(),
        start.getUTCDate(),
      ),
    );

    const endDate = new Date(
      Date.UTC(
        end.getUTCFullYear(),
        end.getUTCMonth(),
        end.getUTCDate(),
      ),
    );

    const today = new Date();
    const todayUtc = new Date(
      Date.UTC(
        today.getUTCFullYear(),
        today.getUTCMonth(),
        today.getUTCDate(),
      ),
    );

    if (startDate < todayUtc) {
      throw new BadRequestException(
        'Check-in date cannot be in the past.',
      );
    }

    if (endDate <= startDate) {
      throw new BadRequestException(
        'Check-out date must be after check-in date.',
      );
    }

    const numberOfNights = Math.round(
      (endDate.getTime() - startDate.getTime()) / ONE_DAY_MS,
    );

    return { startDate, endDate, numberOfNights };
  }

  private buildRoomNightLocks(
    bookingId: Types.ObjectId,
    roomIds: Types.ObjectId[],
    startDate: Date,
    endDate: Date,
    expiresAt: Date,
  ) {
    const locks: {
      roomId: Types.ObjectId;
      night: Date;
      bookingId: Types.ObjectId;
      expiresAt: Date;
    }[] = [];

    for (const roomId of roomIds) {
      for (
        let time = startDate.getTime();
        time < endDate.getTime();
        time += ONE_DAY_MS
      ) {
        locks.push({
          roomId,
          night: new Date(time),
          bookingId,
          expiresAt,
        });
      }
    }

    return locks;
  }

  private async claimRoomNightLocks(
    bookingId: Types.ObjectId,
    roomIds: Types.ObjectId[],
    startDate: Date,
    endDate: Date,
    expiresAt: Date,
  ) {
    const now = new Date();

    // Remove expired locks for the requested rooms and nights.
    await this.roomNightLockModel
      .deleteMany({
        roomId: { $in: roomIds },
        night: {
          $gte: startDate,
          $lt: endDate,
        },
        expiresAt: { $lte: now },
      })
      .exec();

    const locks = this.buildRoomNightLocks(
      bookingId,
      roomIds,
      startDate,
      endDate,
      expiresAt,
    );

    try {
      await this.roomNightLockModel.insertMany(locks);
    } catch (error: unknown) {
      // Remove any partial locks inserted for this booking.
      await this.roomNightLockModel
        .deleteMany({ bookingId })
        .exec()
        .catch(() => undefined);

      const mongoError = error as { code?: number };

      if (mongoError.code === 11000) {
        throw new ConflictException(
          'One or more selected rooms have just been booked by another user.',
        );
      }

      throw error;
    }
  }

  async createBooking(
    userId: string,
    dto: CreateHotelBookingDto,
  ) {
    if (
      !Types.ObjectId.isValid(userId) ||
      !Types.ObjectId.isValid(dto.hotelId)
    ) {
      throw new BadRequestException('Invalid user or hotel ID.');
    }

    const { startDate, endDate, numberOfNights } =
      this.parseAndValidateDates(dto.checkIn, dto.checkOut);

    const roomIds = dto.rooms.map((room) => room.roomId);

    if (new Set(roomIds).size !== roomIds.length) {
      throw new BadRequestException(
        'The same room cannot be selected more than once.',
      );
    }

    // M4 verifies that the rooms belong to the hotel,
    // are active, and are available for the requested dates.
    const availableRooms =
      await this.availabilityService.assertRoomsBookable(
        dto.hotelId,
        roomIds,
        startDate,
        endDate,
      );

    const availableById = new Map(
      availableRooms.map((room) => [
        String(room._id),
        room,
      ]),
    );

    let totalAdults = 0;
    let totalPrice = 0;

    const bookedRooms = dto.rooms.map((requestedRoom) => {
      const room = availableById.get(requestedRoom.roomId);

      if (!room) {
        throw new ConflictException(
          'One or more selected rooms are unavailable.',
        );
      }

      const childrenAges = requestedRoom.childrenAges ?? [];
      const adults = requestedRoom.adults;
      const totalGuests = adults + childrenAges.length;

      if (totalGuests < 1) {
        throw new BadRequestException(
          'Each booked room must have at least one guest.',
        );
      }

      if (totalGuests > room.maxOccupancy) {
        throw new BadRequestException(
          `Room ${room.name} exceeds its maximum occupancy.`,
        );
      }

      totalAdults += adults;

      const roomTotal =
        Math.round(
          room.pricePerNight * numberOfNights * 100,
        ) / 100;

      totalPrice += roomTotal;

      return {
        roomId: room._id,
        pricePerNight: room.pricePerNight,
        adults,
        childrenAges,
        maxOccupancy: room.maxOccupancy,
        totalPrice: roomTotal,
      };
    });

    if (totalAdults < 1) {
      throw new BadRequestException(
        'A reservation must include at least one adult.',
      );
    }

    totalPrice = Math.round(totalPrice * 100) / 100;

    const holdExpiresAt = new Date(
      Date.now() + HOLD_DURATION_MS,
    );

    // Create one pending reservation for all selected rooms.
    const booking = await this.hotelBookingModel.create({
      userId: new Types.ObjectId(userId),
      hotelId: new Types.ObjectId(dto.hotelId),
      rooms: bookedRooms,
      checkIn: startDate,
      checkOut: endDate,
      numberOfNights,
      totalPrice,
      status: HotelBookingStatus.PendingPayment,
      holdExpiresAt,
      reference: null,
    });

    const lockRoomIds = roomIds.map(
      (roomId) => new Types.ObjectId(roomId),
    );

    try {
      // The unique roomId + night index prevents double booking.
      await this.claimRoomNightLocks(
        booking._id,
        lockRoomIds,
        startDate,
        endDate,
        holdExpiresAt,
      );
    } catch (error: unknown) {
      await this.hotelBookingModel
        .deleteOne({ _id: booking._id })
        .exec()
        .catch(() => undefined);

      throw error;
    }

    return {
      message: 'Rooms are held for 10 minutes pending payment.',
      booking,
      holdExpiresAt,
    };
  }

  /**
   * Called by the payment integration after a verified successful payment.
   * Do not expose this as a public endpoint that accepts an unverified
   * payment-success request from a client.
   */
  async confirmBookingAfterPayment(bookingId: string) {
    if (!Types.ObjectId.isValid(bookingId)) {
      throw new BadRequestException('Invalid booking ID.');
    }

    const bookingObjectId = new Types.ObjectId(bookingId);
    const now = new Date();

    const pendingBooking = await this.hotelBookingModel
      .findOne({
        _id: bookingObjectId,
        status: HotelBookingStatus.PendingPayment,
        holdExpiresAt: { $gt: now },
      })
      .exec();

    if (!pendingBooking) {
      throw new ConflictException(
        'The booking does not exist, is no longer pending, or its payment hold has expired.',
      );
    }

    const expectedLockCount =
      pendingBooking.rooms.length * pendingBooking.numberOfNights;

    const actualLockCount =
      await this.roomNightLockModel.countDocuments({
        bookingId: bookingObjectId,
      });

    if (actualLockCount !== expectedLockCount) {
      throw new ConflictException(
        'The booking does not have all its room locks.',
      );
    }

    // Keep the room locks until checkout, not just until the
    // original 10-minute payment hold expires.
    await this.roomNightLockModel
      .updateMany(
        { bookingId: bookingObjectId },
        {
          $set: {
            expiresAt: pendingBooking.checkOut,
          },
        },
      )
      .exec();

    const reference =
      `HTL-${randomBytes(6).toString('hex').toUpperCase()}`;

    // The conditional update prevents confirmation after expiry
    // or a second confirmation of the same booking.
    const confirmedBooking = await this.hotelBookingModel
      .findOneAndUpdate(
        {
          _id: bookingObjectId,
          status: HotelBookingStatus.PendingPayment,
          holdExpiresAt: { $gt: new Date() },
        },
        {
          $set: {
            status: HotelBookingStatus.Confirmed,
            reference,
          },
        },
        { new: true },
      )
      .exec();

    if (!confirmedBooking) {
      throw new ConflictException(
        'The booking could not be confirmed because its payment hold has expired or its status has changed.',
      );
    }

    return confirmedBooking;
  }

  async findMyBookings(userId: string) {
    if (!Types.ObjectId.isValid(userId)) {
      throw new BadRequestException('Invalid user ID.');
    }

    const bookings = await this.hotelBookingModel
      .find({ userId: new Types.ObjectId(userId) })
      .sort({ checkIn: 1 })
      .exec();

    const today = new Date();
    today.setUTCHours(0, 0, 0, 0);

    const upcoming = bookings.filter(
      (booking) =>
        booking.status === HotelBookingStatus.Confirmed &&
        booking.checkOut > today,
    );

    const past = bookings.filter(
      (booking) =>
        booking.status === HotelBookingStatus.Completed ||
        (
          booking.status === HotelBookingStatus.Confirmed &&
          booking.checkOut <= today
        ),
    );

    const cancelled = bookings.filter(
      (booking) =>
        booking.status === HotelBookingStatus.Cancelled,
    );

    const pendingPayment = bookings.filter(
      (booking) =>
        booking.status === HotelBookingStatus.PendingPayment &&
        booking.holdExpiresAt > new Date(),
    );

    return {
      upcoming,
      past,
      cancelled,
      pendingPayment,
    };
  }

  async findMyBookingById(
    userId: string,
    bookingId: string,
  ) {
    if (
      !Types.ObjectId.isValid(userId) ||
      !Types.ObjectId.isValid(bookingId)
    ) {
      throw new BadRequestException('Invalid booking or user ID.');
    }

    const booking = await this.hotelBookingModel
      .findOne({
        _id: new Types.ObjectId(bookingId),
        userId: new Types.ObjectId(userId),
      })
      .exec();

    if (!booking) {
      throw new NotFoundException('Booking not found.');
    }

    return booking;
  }

  /**
   * M4 can call this method from its hotel moderator reservations endpoint.
   * M4's controller must enforce that the moderator manages this hotel.
   */
  async findReservationsForHotel(hotelId: string) {
    if (!Types.ObjectId.isValid(hotelId)) {
      throw new BadRequestException('Invalid hotel ID.');
    }

    return this.hotelBookingModel
      .find({
        hotelId: new Types.ObjectId(hotelId),
      })
      .sort({ checkIn: 1, createdAt: -1 })
      .exec();
  }

  async cancelBooking(
    userId: string,
    bookingId: string,
  ) {
    const booking = await this.findMyBookingById(
      userId,
      bookingId,
    );

    if (booking.status !== HotelBookingStatus.Confirmed) {
      throw new BadRequestException(
        'Only confirmed bookings can be cancelled.',
      );
    }

    if (booking.checkIn <= new Date()) {
      throw new BadRequestException(
        'A booking cannot be cancelled after check-in has started.',
      );
    }

    const refundPercent =
      await this.hotelsService.calculateRefundPercent(
        String(booking.hotelId),
        booking.checkIn,
      );

    const refundAmount =
      Math.round(
        (booking.totalPrice * refundPercent / 100) * 100,
      ) / 100;

    // The real payment-provider refund must be completed through
    // the payment integration before this cancellation is finalized.
    const cancelledBooking = await this.hotelBookingModel
      .findOneAndUpdate(
        {
          _id: booking._id,
          userId: new Types.ObjectId(userId),
          status: HotelBookingStatus.Confirmed,
          checkIn: { $gt: new Date() },
        },
        {
          $set: {
            status: HotelBookingStatus.Cancelled,
            refundAmount,
          },
        },
        { new: true },
      )
      .exec();

    if (!cancelledBooking) {
      throw new ConflictException(
        'The booking could not be cancelled because its status has changed or check-in has started.',
      );
    }

    await this.roomNightLockModel
      .deleteMany({ bookingId: cancelledBooking._id })
      .exec();

    return {
      message: 'Booking cancelled.',
      booking: cancelledBooking,
      refundPercent,
      refundAmount,
      refundIntegrationPending: true,
    };
  }
}
