import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { AvailabilityService } from './availability.service';
import { CreateHotelDto } from './dto/create-hotel.dto';
import { UpdateHotelDto } from './dto/update-hotel.dto';
import { UpdatePoliciesDto } from './dto/policies.dto';
import { HotelDetailsQueryDto, SearchHotelsDto } from './dto/queries.dto';
import { AuthUser } from './hotels.integration';
import { Hotel, HotelDocument } from './schemas/hotel.schema';
import { HotelPolicy, HotelPolicyDocument } from './schemas/hotel-policy.schema';
import { nightsBetween, parseDay, parseStay, todayUtc } from './utils/date.util';
import { escapeRegex, oid, paginate } from './utils/misc.util';
import { assertCanManageHotel } from './utils/permissions';
import { pickRefundPercent } from './utils/refund-tier.util';
export interface HotelSearchItem {
  id: unknown;
  name: string;
  address: string;
  city: string;
  country: string;
  description: string;
  photos: string[];
  starClass: number;
  amenities: string[];
  averageRating: number;
  ratingsCount: number;
  cheapestPricePerNight: number;
  nights: number;
  availableRoomsCount: number;
}

@Injectable()
export class HotelsService {
  constructor(
    @InjectModel(Hotel.name) private readonly hotelModel: Model<HotelDocument>,
    @InjectModel(HotelPolicy.name) private readonly policyModel: Model<HotelPolicyDocument>,
    private readonly availability: AvailabilityService,
  ) {}

  /** HTL-01 (admin creates the hotel). A default policy document is created with it. */
  async create(dto: CreateHotelDto) {
    const hotel = await this.hotelModel.create(this.pickHotelFields(dto));
    await this.policyModel.create({ hotelId: hotel._id });
    return hotel;
  }

  /** HTL-01 (moderator edits their own hotel; admin may too). */
  async update(id: string, dto: UpdateHotelDto, user: AuthUser) {
    assertCanManageHotel(user, id, { allowAdmin: true });
    const hotel = await this.hotelModel.findByIdAndUpdate(
      id,
      { $set: this.pickHotelFields(dto) },
      { new: true, runValidators: true },
    );
    if (!hotel) throw new NotFoundException('Hotel not found');
    return hotel;
  }

  /** HTL-02: public details page. Available rooms are included when both dates are given. */
  async findPublicById(id: string, query: HotelDetailsQueryDto) {
    const hotel = await this.hotelModel.findById(id).lean();
    if (!hotel || !hotel.isActive) throw new NotFoundException('Hotel not found');
    const policy = await this.getPolicy(id);

    const details: Record<string, unknown> = { ...hotel, policy };
    if (query.checkIn || query.checkOut) {
      if (!query.checkIn || !query.checkOut) {
        throw new BadRequestException('Provide both checkIn and checkOut to see available rooms');
      }
      const stay = parseStay(query.checkIn, query.checkOut);
      details.availableRooms = await this.availability.listFreeRooms(id, stay.checkIn, stay.checkOut);
    }
    return details;
  }

  /** HTL-09 / HTL-10: replace the hotel's check-in/out times and cancellation tiers. */
  async updatePolicies(id: string, dto: UpdatePoliciesDto, user: AuthUser) {
    assertCanManageHotel(user, id, { allowAdmin: false });
    if (!(await this.hotelModel.exists({ _id: oid(id) }))) throw new NotFoundException('Hotel not found');

    const thresholds = new Set<number>();
    for (const tier of dto.cancellationTiers) {
      if (thresholds.has(tier.daysBeforeCheckIn)) {
        throw new BadRequestException(`Duplicate cancellation tier threshold: ${tier.daysBeforeCheckIn} days`);
      }
      thresholds.add(tier.daysBeforeCheckIn);
    }
    const tiers = [...dto.cancellationTiers]
      .sort((a, b) => b.daysBeforeCheckIn - a.daysBeforeCheckIn)
      .map((t) => ({ daysBeforeCheckIn: t.daysBeforeCheckIn, refundPercent: t.refundPercent }));

    return this.policyModel
      .findOneAndUpdate(
        { hotelId: oid(id) },
        { $set: { checkInTime: dto.checkInTime, checkOutTime: dto.checkOutTime, cancellationTiers: tiers } },
        { new: true, upsert: true, setDefaultsOnInsert: true },
      )
      .lean();
  }

  /** FOR LEADER (PAY-02) and M5: the hotel's policy (times + tiers). */
  async getPolicy(hotelId: string) {
    const policy = await this.policyModel.findOne({ hotelId: oid(hotelId) }).lean();
    return policy ?? { hotelId, checkInTime: '14:00', checkOutTime: '12:00', cancellationTiers: [] };
  }

  /**
   * FOR M5 (HTL-21): refund percentage if the guest cancels today.
   * daysRemaining = whole days between today (UTC) and the check-in day.
   */
  async calculateRefundPercent(hotelId: string, checkIn: Date): Promise<number> {
    const policy = await this.getPolicy(hotelId);
    const daysRemaining = nightsBetween(todayUtc(), parseDay(checkIn.toISOString().slice(0, 10)));
    return pickRefundPercent(policy.cancellationTiers, daysRemaining);
  }

  /** HTL-11 + HTL-12: search, filter, sort, paginate (page size 10). */
  async search(query: SearchHotelsDto) {
    if (!query.city && !query.country) throw new BadRequestException('Provide a city or a country');
    const stay = parseStay(query.checkIn, query.checkOut);
    const guests = Number(query.guests ?? 1);
    const roomsWanted = Number(query.rooms ?? 1);
    const minPrice = query.minPrice !== undefined ? Number(query.minPrice) : undefined;
    const maxPrice = query.maxPrice !== undefined ? Number(query.maxPrice) : undefined;
    const minRating = query.minRating !== undefined ? Number(query.minRating) : undefined;
    if (minPrice !== undefined && maxPrice !== undefined && minPrice > maxPrice) {
      throw new BadRequestException('minPrice cannot be greater than maxPrice');
    }

    const filter: Record<string, unknown> = { isActive: true };
    if (query.city) filter.city = new RegExp(`^${escapeRegex(query.city.trim())}$`, 'i');
    if (query.country) filter.country = new RegExp(`^${escapeRegex(query.country.trim())}$`, 'i');
    const hotels = await this.hotelModel.find(filter).lean();

    const freeByHotel = await this.availability.getFreeRoomsByHotel(
      hotels.map((hotel) => hotel._id),
      stay.checkIn,
      stay.checkOut,
    );

        const matches: HotelSearchItem[] = [];
    for (const hotel of hotels) {
      const free = freeByHotel.get(String(hotel._id)) ?? [];
      if (free.length < roomsWanted) continue;

      // Best case: take the N roomsWanted rooms with the highest capacity.
      const capacity = [...free]
        .sort((a, b) => b.maxOccupancy - a.maxOccupancy)
        .slice(0, roomsWanted)
        .reduce((sum, room) => sum + room.maxOccupancy, 0);
      if (capacity < guests) continue;

      const cheapest = Math.min(...free.map((room) => room.pricePerNight));
      if (minPrice !== undefined && cheapest < minPrice) continue;
      if (maxPrice !== undefined && cheapest > maxPrice) continue;
      if (minRating !== undefined && !(hotel.ratingsCount > 0 && hotel.averageRating >= minRating)) continue;

      matches.push({
        id: hotel._id,
        name: hotel.name,
        address: hotel.address,
        city: hotel.city,
        country: hotel.country,
        description: hotel.description,
        photos: hotel.photos,
        starClass: hotel.starClass,
        amenities: hotel.amenities,
        averageRating: hotel.averageRating,
        ratingsCount: hotel.ratingsCount,
        cheapestPricePerNight: cheapest,
        nights: stay.nights,
        availableRoomsCount: free.length,
      });
    }

    const sortBy = query.sortBy ?? 'price';
    const order = query.order ?? (sortBy === 'rating' ? 'desc' : 'asc');
    const direction = order === 'asc' ? 1 : -1;
    matches.sort((a, b) => {
      if (sortBy === 'rating') {
        // unrated hotels count as the lowest rating
        const ra = a.ratingsCount > 0 ? a.averageRating : -1;
        const rb = b.ratingsCount > 0 ? b.averageRating : -1;
        return (ra - rb) * direction;
      }
      return (a.cheapestPricePerNight - b.cheapestPricePerNight) * direction;
    });

    return paginate(matches, query.page);
  }

  /** HTL-08 (permission is checked here, data comes from AvailabilityService). */
  async getRoomStatuses(hotelId: string, from: string, to: string, user: AuthUser) {
    assertCanManageHotel(user, hotelId, { allowAdmin: false });
    const start = parseDay(from, 'from');
    const end = parseDay(to, 'to');
    if (end <= start) throw new BadRequestException('to must be after from');
    return this.availability.getRoomStatuses(hotelId, start, end);
  }

  private pickHotelFields(dto: Partial<CreateHotelDto>): Record<string, unknown> {
    const fields: Record<string, unknown> = {};
    for (const key of ['name', 'address', 'city', 'country', 'description', 'photos', 'starClass', 'amenities'] as const) {
      if (dto[key] !== undefined) fields[key] = dto[key];
    }
    return fields;
  }

    async findAll() {
    const hotels = await this.hotelModel.find().sort({ createdAt: -1 }).lean();
    return {
      data: hotels,
      meta: {
        page: 1,
        pageSize: hotels.length,
        total: hotels.length,
        totalPages: 1,
      },
    };
  }
    
}