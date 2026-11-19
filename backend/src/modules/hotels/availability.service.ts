import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { CreateAvailabilityDto, AvailabilityOperation, UpdateAvailabilityDto } from './dto/availability.dto';
import { AuthUser } from './hotels.integration';
import { ReservationsReader } from './reservations.reader';
import { Room, RoomDocument } from './schemas/room.schema';
import {
  AvailabilityKind,
  RoomAvailability,
  RoomAvailabilityDocument,
} from './schemas/room-availability.schema';
import { isCovered, nightsBetween, parseRange, rangesOverlap, todayUtc } from './utils/date.util';
import { oid } from './utils/misc.util';
import { assertCanManageHotel } from './utils/permissions';

export interface RoomLean {
  _id: Types.ObjectId;
  hotelId: Types.ObjectId;
  name: string;
  type: string;
  beds: number;
  maxOccupancy: number;
  pricePerNight: number;
  isActive: boolean;
}

interface RangeLean {
  roomId: Types.ObjectId;
  kind: AvailabilityKind;
  startDate: Date;
  endDate: Date;
}

/**
 * Overlap prevention (division file: availability.service.ts).
 * Answers "which rooms are free for these dates?" using three sources:
 *   1. bookable ranges the moderator defined (HTL-04)
 *   2. blocked ranges (HTL-06)
 *   3. Confirmed / unexpired Pending Payment reservations (read from M5)
 */
@Injectable()
export class AvailabilityService {
  constructor(
    @InjectModel(Room.name) private readonly roomModel: Model<RoomDocument>,
    @InjectModel(RoomAvailability.name) private readonly availabilityModel: Model<RoomAvailabilityDocument>,
    private readonly reservations: ReservationsReader,
  ) {}

  // ------------------------------------------------------------------ queries

  /** Free rooms of several hotels for [checkIn, checkOut), grouped by hotel id. Used by search (HTL-11). */
  async getFreeRoomsByHotel(hotelIds: Types.ObjectId[], checkIn: Date, checkOut: Date): Promise<Map<string, RoomLean[]>> {
    const result = new Map<string, RoomLean[]>();
    if (hotelIds.length === 0) return result;

    const rooms = (await this.roomModel
      .find({ hotelId: { $in: hotelIds }, isActive: true })
      .lean()) as unknown as RoomLean[];
    if (rooms.length === 0) return result;

    const roomIds = rooms.map((room) => room._id);
    const ranges = (await this.availabilityModel
      .find({ roomId: { $in: roomIds }, startDate: { $lt: checkOut }, endDate: { $gt: checkIn } })
      .lean()) as unknown as RangeLean[];
    const reservedRoomIds = await this.reservations.findBlockingRoomIds(roomIds, checkIn, checkOut);

    const available = new Map<string, RangeLean[]>();
    const blocked = new Set<string>();
    for (const range of ranges) {
      const key = String(range.roomId);
      if (range.kind === AvailabilityKind.BLOCKED) blocked.add(key);
      else available.set(key, [...(available.get(key) ?? []), range]);
    }

    for (const room of rooms) {
      const key = String(room._id);
      const isFree =
        !reservedRoomIds.has(key) && !blocked.has(key) && isCovered(available.get(key) ?? [], checkIn, checkOut);
      if (isFree) {
        const hotelKey = String(room.hotelId);
        result.set(hotelKey, [...(result.get(hotelKey) ?? []), room]);
      }
    }
    return result;
  }

  /** HTL-15: a hotel's free rooms with price per night and total stay price. */
  async listFreeRooms(hotelId: string, checkIn: Date, checkOut: Date) {
    const free = (await this.getFreeRoomsByHotel([oid(hotelId)], checkIn, checkOut)).get(hotelId) ?? [];
    const nights = nightsBetween(checkIn, checkOut);
    return free.map((room) => ({
      id: room._id,
      name: room.name,
      type: room.type,
      beds: room.beds,
      maxOccupancy: room.maxOccupancy,
      pricePerNight: room.pricePerNight,
      nights,
      totalStayPrice: Math.round(room.pricePerNight * nights * 100) / 100,
    }));
  }

  /**
   * FOR MEMBER 5 (HTL-16 / HTL-18): call this before creating a Pending Payment reservation.
   * Throws if any room is not in this hotel, is deactivated, or is not free for the dates.
   * IMPORTANT: this is a read check. M5 must still create the reservation atomically
   * (e.g. unique/guarded insert or transaction) so two requests cannot both pass.
   */
  async assertRoomsBookable(hotelId: string, roomIds: string[], checkIn: Date, checkOut: Date): Promise<RoomLean[]> {
    const free = (await this.getFreeRoomsByHotel([oid(hotelId)], checkIn, checkOut)).get(hotelId) ?? [];
    const freeById = new Map(free.map((room) => [String(room._id), room]));
    const chosen: RoomLean[] = [];
    for (const id of new Set(roomIds)) {
      const room = freeById.get(String(id));
      if (!room) throw new ConflictException(`Room ${id} is not available for the selected dates`);
      chosen.push(room);
    }
    return chosen;
  }

  /** HTL-08: status of every room of the hotel for a date range. */
  async getRoomStatuses(hotelId: string, from: Date, to: Date) {
    const rooms = (await this.roomModel.find({ hotelId: oid(hotelId) }).sort({ name: 1 }).lean()) as unknown as RoomLean[];
    const roomIds = rooms.map((room) => room._id);
    const ranges = (await this.availabilityModel
      .find({ roomId: { $in: roomIds }, startDate: { $lt: to }, endDate: { $gt: from } })
      .lean()) as unknown as RangeLean[];
    const reservations = await this.reservations.findBlockingReservations(roomIds, from, to);

    return rooms.map((room) => {
      const key = String(room._id);
      const roomRanges = ranges.filter((range) => String(range.roomId) === key);
      const bookings = reservations.filter((reservation) => reservation.roomId === key);
      const blockedRanges = roomRanges.filter((range) => range.kind === AvailabilityKind.BLOCKED);
      const open = roomRanges.filter((range) => range.kind === AvailabilityKind.AVAILABLE);

      let status: 'Booked' | 'Blocked' | 'Available' | 'Not Offered';
      if (bookings.length > 0) status = 'Booked';
      else if (blockedRanges.length > 0) status = 'Blocked';
      else if (isCovered(open, from, to)) status = 'Available';
      else status = 'Not Offered'; // the moderator has not opened these dates for booking

      return {
        roomId: room._id,
        name: room.name,
        type: room.type,
        isActive: room.isActive,
        status,
        bookedReferences: bookings.map((b) => b.reference),
      };
    });
  }

  // ---------------------------------------------------------------- mutations

  /** HTL-04: define a bookable date range. Ranges of one room must not overlap. */
  async addAvailability(hotelId: string, roomId: string, dto: CreateAvailabilityDto, user: AuthUser) {
    assertCanManageHotel(user, hotelId, { allowAdmin: false });
    await this.getRoomOrThrow(hotelId, roomId);
    const { start, end } = parseRange(dto.startDate, dto.endDate);

    const overlapping = await this.availabilityModel.exists({
      roomId: oid(roomId),
      kind: AvailabilityKind.AVAILABLE,
      startDate: { $lt: end },
      endDate: { $gt: start },
    });
    if (overlapping) {
      throw new ConflictException('This range overlaps an existing bookable range of the room');
    }
    return this.availabilityModel.create({
      hotelId: oid(hotelId),
      roomId: oid(roomId),
      kind: AvailabilityKind.AVAILABLE,
      startDate: start,
      endDate: end,
    });
  }

  /** HTL-05 / HTL-06: block, unblock, or remove a bookable range. */
  async updateAvailability(hotelId: string, roomId: string, dto: UpdateAvailabilityDto, user: AuthUser) {
    assertCanManageHotel(user, hotelId, { allowAdmin: false });
    await this.getRoomOrThrow(hotelId, roomId);
    const { start, end } = parseRange(dto.startDate, dto.endDate);

    switch (dto.operation) {
      case AvailabilityOperation.BLOCK: {
        await this.assertNoActiveReservations(roomId, start, end, 'Cannot block these dates');
        const alreadyBlocked = await this.availabilityModel.exists({
          roomId: oid(roomId),
          kind: AvailabilityKind.BLOCKED,
          startDate: { $lt: end },
          endDate: { $gt: start },
        });
        if (alreadyBlocked) throw new ConflictException('These dates overlap an existing blocked range');
        return this.availabilityModel.create({
          hotelId: oid(hotelId),
          roomId: oid(roomId),
          kind: AvailabilityKind.BLOCKED,
          startDate: start,
          endDate: end,
        });
      }
      case AvailabilityOperation.UNBLOCK: {
        const removed = await this.availabilityModel.deleteOne({
          roomId: oid(roomId),
          kind: AvailabilityKind.BLOCKED,
          startDate: start,
          endDate: end,
        });
        if (removed.deletedCount === 0) throw new NotFoundException('No blocked range with exactly these dates');
        return { message: 'Blocked range removed' };
      }
      case AvailabilityOperation.REMOVE_AVAILABLE: {
        const range = await this.availabilityModel.findOne({
          roomId: oid(roomId),
          kind: AvailabilityKind.AVAILABLE,
          startDate: start,
          endDate: end,
        });
        if (!range) throw new NotFoundException('No bookable range with exactly these dates');
        await this.assertNoActiveReservations(roomId, start, end, 'Availability cannot be removed');
        await range.deleteOne();
        return { message: 'Bookable range removed' };
      }
      default:
        throw new BadRequestException('Unknown operation');
    }
  }

  /** Rejects with 409 if a Confirmed / unexpired Pending Payment reservation overlaps [start, end). */
  async assertNoActiveReservations(roomId: string, start: Date, end: Date, message: string): Promise<void> {
    const found = await this.reservations.findBlockingReservations([oid(roomId)], start, end);
    const overlapping = found.filter((r) => rangesOverlap(start, end, r.checkIn, r.checkOut));
    if (overlapping.length > 0) {
      const refs = overlapping.map((r) => r.reference ?? '(pending)').join(', ');
      throw new ConflictException(`${message}: overlaps reservation(s) ${refs}`);
    }
  }

  /** Rejects if the room has any current/future Confirmed or Pending Payment reservation (used to deactivate). */
  async assertNoUpcomingReservations(roomId: string, message: string): Promise<void> {
    const farFuture = new Date(Date.UTC(todayUtc().getUTCFullYear() + 100, 0, 1));
    await this.assertNoActiveReservations(roomId, todayUtc(), farFuture, message);
  }

  async getRoomOrThrow(hotelId: string, roomId: string): Promise<RoomDocument> {
    const room = await this.roomModel.findOne({ _id: oid(roomId), hotelId: oid(hotelId) });
    if (!room) throw new NotFoundException('Room not found in this hotel');
    return room;
  }
}