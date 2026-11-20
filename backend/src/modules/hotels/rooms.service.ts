import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { AvailabilityService } from './availability.service';
import { CreateRoomDto } from './dto/create-room.dto';
import { UpdateRoomDto } from './dto/update-room.dto';
import { AuthUser } from './hotels.integration';
import { ReservationsReader } from './reservations.reader';
import { Hotel, HotelDocument } from './schemas/hotel.schema';
import { RoomAvailability, RoomAvailabilityDocument } from './schemas/room-availability.schema';
import { Room, RoomDocument } from './schemas/room.schema';
import { oid } from './utils/misc.util';
import { assertCanManageHotel } from './utils/permissions';

@Injectable()
export class RoomsService {
  constructor(
    @InjectModel(Hotel.name) private readonly hotelModel: Model<HotelDocument>,
    @InjectModel(Room.name) private readonly roomModel: Model<RoomDocument>,
    @InjectModel(RoomAvailability.name) private readonly availabilityModel: Model<RoomAvailabilityDocument>,
    private readonly availability: AvailabilityService,
    private readonly reservations: ReservationsReader,
  ) {}

  /** HTL-03 */
  async create(hotelId: string, dto: CreateRoomDto, user: AuthUser) {
    assertCanManageHotel(user, hotelId, { allowAdmin: false });
    if (!(await this.hotelModel.exists({ _id: oid(hotelId) }))) throw new NotFoundException('Hotel not found');
    try {
      return await this.roomModel.create({ ...this.pickRoomFields(dto), hotelId: oid(hotelId) });
    } catch (error) {
      if ((error as { code?: number }).code === 11000) {
        throw new ConflictException('A room with this number/name already exists in this hotel');
      }
      throw error;
    }
  }

  /** Moderator's list of the hotel's rooms (including deactivated ones). */
  async list(hotelId: string, user: AuthUser) {
    assertCanManageHotel(user, hotelId, { allowAdmin: false });
    return this.roomModel.find({ hotelId: oid(hotelId) }).sort({ name: 1 }).lean();
  }

  /** HTL-05 (edit) and HTL-06 (deactivate). Price changes never touch existing reservations. */
  async update(hotelId: string, roomId: string, dto: UpdateRoomDto, user: AuthUser) {
    assertCanManageHotel(user, hotelId, { allowAdmin: false });
    const room = await this.availability.getRoomOrThrow(hotelId, roomId);

    if (dto.isActive === false && room.isActive) {
      await this.availability.assertNoUpcomingReservations(roomId, 'Cannot deactivate this room');
    }
    const changes: Record<string, unknown> = this.pickRoomFields(dto);
    if (dto.isActive !== undefined) changes.isActive = dto.isActive;

    try {
      room.set(changes);
      return await room.save();
    } catch (error) {
      if ((error as { code?: number }).code === 11000) {
        throw new ConflictException('A room with this number/name already exists in this hotel');
      }
      throw error;
    }
  }

  /** HTL-06: deletion is allowed only for rooms that have never been reserved. */
  async remove(hotelId: string, roomId: string, user: AuthUser) {
    assertCanManageHotel(user, hotelId, { allowAdmin: false });
    const room = await this.availability.getRoomOrThrow(hotelId, roomId);
    if (await this.reservations.hasEverBeenReserved(room._id)) {
      throw new ConflictException('This room has been reserved before and cannot be deleted. Deactivate it instead.');
    }
    await this.availabilityModel.deleteMany({ roomId: room._id });
    await room.deleteOne();
    return { message: 'Room deleted' };
  }

  private pickRoomFields(dto: Partial<CreateRoomDto>): Record<string, unknown> {
    const fields: Record<string, unknown> = {};
    for (const key of ['name', 'type', 'beds', 'maxOccupancy', 'pricePerNight'] as const) {
      if (dto[key] !== undefined) fields[key] = dto[key];
    }
    return fields;
  }
}