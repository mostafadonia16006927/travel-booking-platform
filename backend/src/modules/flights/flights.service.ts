import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { CreateAirlineDto, UpdateAirlineDto } from './dto/airline.dto';
import { CreateAirportDto, UpdateAirportDto } from './dto/airport.dto';
import { CabinInputDto, CreateFlightDto, SearchFlightsDto, UpdateCabinDto, UpdateFlightDto, UpdatePolicyDto } from './dto/flight.dto';
import { AuthUser, assertCanManageAirline, ROLE } from './flights.integration';
import { Airline, AirlineDocument } from './schemas/airline.schema';
import { AirlinePolicy, AirlinePolicyDocument } from './schemas/airline-policy.schema';
import { Airport, AirportDocument } from './schemas/airport.schema';
import { Cabin, CabinDocument } from './schemas/cabin.schema';
import { Flight, FlightDocument } from './schemas/flight.schema';
import { localDayRange, parseFlightInstant, validateTimeZone } from './utils/timezone.util';

const oid = (id: string) => new Types.ObjectId(id);
const escapeRegex = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const publicPage = <T>(items: T[], page = 1, limit = 10) => ({ items, page, limit, total: items.length, totalPages: Math.ceil(items.length / limit) });

@Injectable()
export class FlightsService {
  constructor(
    @InjectModel(Airline.name) private readonly airlineModel: Model<AirlineDocument>,
    @InjectModel(Airport.name) private readonly airportModel: Model<AirportDocument>,
    @InjectModel(Flight.name) private readonly flightModel: Model<FlightDocument>,
    @InjectModel(Cabin.name) private readonly cabinModel: Model<CabinDocument>,
    @InjectModel(AirlinePolicy.name) private readonly policyModel: Model<AirlinePolicyDocument>,
  ) {}

  async createAirline(dto: CreateAirlineDto) {
    const airline = await this.airlineModel.create({ ...dto, code: dto.code.trim().toUpperCase() });
    await this.policyModel.create({ airlineId: airline._id });
    return airline;
  }

  async listAirlines(q?: string) {
    const filter: Record<string, unknown> = { isActive: true };
    if (q?.trim()) {
      const re = new RegExp(escapeRegex(q.trim()), 'i');
      filter.$or = [{ name: re }, { code: re }, { country: re }];
    }
    return this.airlineModel.find(filter).sort({ name: 1 }).lean();
  }

  async getAirline(id: string) {
    const airline = await this.airlineModel.findOne({ _id: oid(id), isActive: true }).lean();
    if (!airline) throw new NotFoundException('Airline not found');
    const policy = await this.getPolicy(id);
    return { ...airline, policy };
  }

  async updateAirline(id: string, dto: UpdateAirlineDto, user: AuthUser) {
    assertCanManageAirline(user, id);
    const result = await this.airlineModel.findByIdAndUpdate(id, { $set: { ...dto, ...(dto.code ? { code: dto.code.toUpperCase() } : {}) } }, { new: true, runValidators: true });
    if (!result) throw new NotFoundException('Airline not found');
    return result;
  }

  async createAirport(dto: CreateAirportDto) {
    validateTimeZone(dto.timeZone);
    return this.airportModel.create({ ...dto, code: dto.code.toUpperCase() });
  }

  async updateAirport(id: string, dto: UpdateAirportDto) {
    if (dto.timeZone) validateTimeZone(dto.timeZone);
    const airport = await this.airportModel.findByIdAndUpdate(id, { $set: dto }, { new: true, runValidators: true });
    if (!airport) throw new NotFoundException('Airport not found');
    return airport;
  }

  async searchAirports(q?: string, city?: string, limit = 20) {
    const filter: Record<string, unknown> = { isActive: true };
    if (q?.trim()) {
      const re = new RegExp(escapeRegex(q.trim()), 'i');
      filter.$or = [{ code: re }, { name: re }, { city: re }, { country: re }];
    }
    if (city?.trim()) filter.city = new RegExp(`^${escapeRegex(city.trim())}$`, 'i');
    return this.airportModel.find(filter).sort({ city: 1, code: 1 }).limit(Math.min(limit, 100)).lean();
  }

  async getAirport(idOrCode: string) {
    const key = idOrCode.toUpperCase();
    const query = /^[0-9a-f]{24}$/i.test(idOrCode) ? { _id: oid(idOrCode), isActive: true } : { code: key, isActive: true };
    const airport = await this.airportModel.findOne(query).lean();
    if (!airport) throw new NotFoundException('Airport not found');
    return airport;
  }

  async createFlight(dto: CreateFlightDto & { airlineId?: string }, user: AuthUser) {
    if (!Types.ObjectId.isValid(dto.departureAirportId) || !Types.ObjectId.isValid(dto.arrivalAirportId)) throw new BadRequestException('Airport identifiers must be valid');
    const airlineId = user.role === ROLE.AIRLINE_MODERATOR ? String(user.providerId ?? '') : String(dto.airlineId ?? '');
    if (!airlineId) throw new BadRequestException('airlineId is required for administrators');
    if (!Types.ObjectId.isValid(airlineId)) throw new BadRequestException('Invalid airline identifier');
    assertCanManageAirline(user, airlineId);
    if (dto.departureAirportId === dto.arrivalAirportId) throw new BadRequestException('Departure and arrival airports must differ');
    if (dto.cabins.length === 0) throw new BadRequestException('At least one cabin is required');
    if (new Set(dto.cabins.map((c) => c.cabinClass)).size !== dto.cabins.length) throw new BadRequestException('Each cabin class may be added only once');
    const [airline, departure, arrival] = await Promise.all([
      this.airlineModel.findOne({ _id: oid(airlineId), isActive: true }),
      this.airportModel.findOne({ _id: oid(dto.departureAirportId), isActive: true }),
      this.airportModel.findOne({ _id: oid(dto.arrivalAirportId), isActive: true }),
    ]);
    if (!airline) throw new NotFoundException('Airline not found or inactive');
    if (!departure || !arrival) throw new NotFoundException('Departure or arrival airport not found');
    const departureAt = parseFlightInstant(dto.departureAt, departure.timeZone);
    const arrivalAt = parseFlightInstant(dto.arrivalAt, arrival.timeZone);
    if (arrivalAt <= departureAt) throw new BadRequestException('Arrival must be after departure');
    const flight = await this.flightModel.create({
      airlineId: airline._id, 
      flightNumber: dto.flightNumber.toUpperCase(),
      departureAirportId: departure._id, 
      arrivalAirportId: arrival._id,
      departureAt, 
      arrivalAt, 
      stops: dto.stops ?? 0, 
      aircraft: dto.aircraft ?? '',
    });
    
    try {
      await this.cabinModel.insertMany(dto.cabins.map((c) => ({ ...c, flightId: flight._id })));
    } catch (error) {
      await this.flightModel.findByIdAndDelete(flight._id);
      throw error;
    }
    return this.getFlight(String(flight._id));
  }

  async updateFlight(id: string, dto: UpdateFlightDto, user: AuthUser) {
    const flight = await this.flightModel.findById(id);
    if (!flight) throw new NotFoundException('Flight not found');
    assertCanManageAirline(user, String(flight.airlineId));
    if (flight.status === 'cancelled') throw new BadRequestException('Cancelled flights cannot be edited');
    const departureAirportId = dto.departureAirportId ?? String(flight.departureAirportId);
    const arrivalAirportId = dto.arrivalAirportId ?? String(flight.arrivalAirportId);
    if (!Types.ObjectId.isValid(departureAirportId) || !Types.ObjectId.isValid(arrivalAirportId)) throw new BadRequestException('Airport identifiers must be valid');
    if (departureAirportId === arrivalAirportId) throw new BadRequestException('Departure and arrival airports must differ');
    const [departureAirport, arrivalAirport] = await Promise.all([
      this.airportModel.findOne({ _id: departureAirportId, isActive: true }),
      this.airportModel.findOne({ _id: arrivalAirportId, isActive: true }),
    ]);
    if (!departureAirport || !arrivalAirport) throw new NotFoundException('Departure or arrival airport not found');
    const departureAt = dto.departureAt ? parseFlightInstant(dto.departureAt, departureAirport.timeZone) : flight.departureAt;
    const arrivalAt = dto.arrivalAt ? parseFlightInstant(dto.arrivalAt, arrivalAirport.timeZone) : flight.arrivalAt;
    if (arrivalAt <= departureAt) throw new BadRequestException('Arrival must be after departure');
    const updates: Record<string, unknown> = { ...dto, departureAirportId, arrivalAirportId, departureAt, arrivalAt };
    const result = await this.flightModel.findByIdAndUpdate(id, { $set: updates as any }, { new: true, runValidators: true });
    return result;
  }

  async addCabin(flightId: string, dto: CabinInputDto, user: AuthUser) {
    const flight = await this.flightModel.findById(flightId);
    if (!flight || !flight.isActive || flight.status !== 'scheduled') throw new NotFoundException('Active scheduled flight not found');
    assertCanManageAirline(user, String(flight.airlineId));
    if (await this.cabinModel.exists({ flightId: flight._id, cabinClass: dto.cabinClass } as any )) {
      throw new BadRequestException('This cabin class already exists for the flight');
    }
    return this.cabinModel.create({ ...dto, flightId: flight._id } as any);
  }

  async updateCabin(flightId: string, cabinId: string, dto: UpdateCabinDto, user: AuthUser) {
    const [flight, cabin] = await Promise.all([
      this.flightModel.findById(flightId),
      this.cabinModel.findOne({ _id: cabinId, flightId }),
    ]);
    if (!flight || !cabin) throw new NotFoundException('Flight or cabin not found');
    assertCanManageAirline(user, String(flight.airlineId));
    if (dto.capacity !== undefined) {
      const updated = await this.cabinModel.findOneAndUpdate(
        { _id: cabinId, $expr: { $lte: [{ $add: ['$heldSeats', '$bookedSeats'] }, dto.capacity] } },
        { $set: dto as any }, { new: true, runValidators: true },
      );
      if (!updated) throw new BadRequestException('Capacity cannot be lower than already held and booked seats');
      return updated;
    }
    return this.cabinModel.findByIdAndUpdate(cabinId, { $set: dto as any }, { new: true, runValidators: true });
  }

  async cancelFlight(id: string, user: AuthUser) {
    const flight = await this.flightModel.findById(id);
    if (!flight) throw new NotFoundException('Flight not found');
    assertCanManageAirline(user, String(flight.airlineId));
    return this.flightModel.findByIdAndUpdate(id, { $set: { status: 'cancelled', isActive: false } }, { new: true });
  }

  async listAirlineFlights(airlineId: string, user: AuthUser, page = 1, limit = 20) {
    assertCanManageAirline(user, airlineId);
    if (!Types.ObjectId.isValid(airlineId)) throw new BadRequestException('Invalid airline identifier');
    const safePage = Math.max(1, Number(page) || 1);
    const safeLimit = Math.min(100, Math.max(1, Number(limit) || 20));
    const filter = { airlineId: oid(airlineId) };
    const [items, total] = await Promise.all([
      this.flightModel.find(filter).sort({ departureAt: 1 }).skip((safePage - 1) * safeLimit).limit(safeLimit).lean(),
      this.flightModel.countDocuments(filter),
    ]);
    return { items, page: safePage, limit: safeLimit, total, totalPages: Math.ceil(total / safeLimit) };
  }

  async getFlight(id: string) {
    const flight = await this.flightModel.findOne({ _id: oid(id), isActive: true }).lean();
    if (!flight) throw new NotFoundException('Flight not found');
    const [airline, departureAirport, arrivalAirport, cabins, policy] = await Promise.all([
      this.airlineModel.findById(flight.airlineId).lean(),
      this.airportModel.findById(flight.departureAirportId).lean(),
      this.airportModel.findById(flight.arrivalAirportId).lean(),
      this.cabinModel.find({ flightId: flight._id, isActive: true }).lean(),
      this.getPolicy(String(flight.airlineId)),
    ]);
    return { ...flight, airline, departureAirport, arrivalAirport, cabins: cabins.map((cabin) => ({ ...cabin, availableSeats: Math.max(0, cabin.capacity - cabin.heldSeats - cabin.bookedSeats) })), policy };
  }

  async search(query: SearchFlightsDto) {
    const [origin, destination] = await Promise.all([this.getAirport(query.origin), this.getAirport(query.destination)]);
    const adults = Number(query.adults ?? 1);
    const children = Number(query.children ?? 0);
    const infants = Number(query.infants ?? 0);
    const passengers = adults + children;
    if (passengers < 1 || infants > adults) throw new BadRequestException('At least one seated passenger is required; infants cannot exceed adults');
    if (query.minPrice !== undefined && query.maxPrice !== undefined && query.minPrice > query.maxPrice) throw new BadRequestException('minPrice cannot exceed maxPrice');
    if (query.returnDate && query.returnDate < query.departureDate) throw new BadRequestException('returnDate must be on or after departureDate');
    const outbound = await this.searchLeg(origin, destination, query.departureDate, query, passengers);
    const inbound = query.returnDate ? await this.searchLeg(destination, origin, query.returnDate, query, passengers) : undefined;
    return { outbound, ...(inbound ? { return: inbound } : {}), passengers: { adults, children, infants } };
  }

  async updatePolicy(airlineId: string, dto: UpdatePolicyDto, user: AuthUser) {
    assertCanManageAirline(user, airlineId);
    if (!(await this.airlineModel.exists({ _id: oid(airlineId) }))) throw new NotFoundException('Airline not found');
    const tiers = dto.cancellationTiers;
    if (tiers) {
      const thresholds = new Set<number>();
      for (const tier of tiers) {
        if (thresholds.has(tier.hoursBeforeDeparture)) throw new BadRequestException(`Duplicate cancellation tier: ${tier.hoursBeforeDeparture} hours`);
        thresholds.add(tier.hoursBeforeDeparture);
      }
      dto.cancellationTiers = [...tiers].sort((a, b) => b.hoursBeforeDeparture - a.hoursBeforeDeparture);
    }
    return this.policyModel.findOneAndUpdate({ airlineId: oid(airlineId) }, { $set: dto }, { new: true, upsert: true, setDefaultsOnInsert: true }).lean();
  }

  async getPolicy(airlineId: string) {
    return (await this.policyModel.findOne({ airlineId: oid(airlineId) }).lean()) ?? { airlineId, cancellationTiers: [], cancellationFee: 0, standardCheckedBaggagePieces: 1, standardCheckedBaggageWeightKg: 23, terms: '', allowCancellation: true };
  }

  async exportFlights(from?: string, to?: string) {
    if (from && Number.isNaN(new Date(from).getTime())) throw new BadRequestException('Invalid from date');
    if (to && Number.isNaN(new Date(to).getTime())) throw new BadRequestException('Invalid to date');
    if (from && to && new Date(from) > new Date(to)) throw new BadRequestException('from must be before to');
    const filter: Record<string, unknown> = {};
    if (from || to) {
      filter.departureAt = {};
      if (from) (filter.departureAt as Record<string, unknown>).$gte = new Date(from);
      if (to) (filter.departureAt as Record<string, unknown>).$lte = new Date(to);
    }
    const flights = await this.flightModel.find(filter).sort({ departureAt: 1 }).lean();
    const lines = [['flightId', 'flightNumber', 'airlineId', 'departureAirportId', 'arrivalAirportId', 'departureAt', 'arrivalAt', 'status', 'cabinClass', 'price', 'currency', 'capacity', 'availableSeats']];
    for (const flight of flights) {
      const cabins = await this.cabinModel.find({ flightId: flight._id }).lean();
      for (const cabin of cabins) lines.push([String(flight._id), flight.flightNumber, String(flight.airlineId), String(flight.departureAirportId), String(flight.arrivalAirportId), flight.departureAt.toISOString(), flight.arrivalAt.toISOString(), flight.status, cabin.cabinClass, String(cabin.price), cabin.currency, String(cabin.capacity), String(Math.max(0, cabin.capacity - cabin.heldSeats - cabin.bookedSeats))]);
    }
    const csv = lines.map((row) => row.map((value) => `"${String(value ?? '').replaceAll('"', '""')}"`).join(',')).join('\r\n');
    return csv;
  }

  private async searchLeg(origin: AirportDocument | any, destination: AirportDocument | any, date: string, query: SearchFlightsDto, passengers: number) {
    const range = localDayRange(date, origin.timeZone);
    const flights = await this.flightModel.find({
      departureAirportId: origin._id, arrivalAirportId: destination._id,
      departureAt: { $gte: range.start, $lt: range.end }, status: 'scheduled', isActive: true,
    }).lean();
    if (!flights.length) return publicPage([], Number(query.page ?? 1), Number(query.limit ?? 10));
    const flightIds = flights.map((flight) => flight._id);
    const cabinFilter: Record<string, unknown> = { flightId: { $in: flightIds }, isActive: true };
    if (query.cabinClass) cabinFilter.cabinClass = query.cabinClass as any ;
    const cabins = await this.cabinModel.find(cabinFilter).lean();
    const cabinMap = new Map<string, typeof cabins>();
    cabins.forEach((cabin) => cabinMap.set(String(cabin.flightId), [...(cabinMap.get(String(cabin.flightId)) ?? []), cabin]));
    const airlineIds = [...new Set(flights.map((flight) => String(flight.airlineId)))].map(oid);
    const airlines = await this.airlineModel.find({ _id: { $in: airlineIds }, isActive: true }).lean();
    const airlineMap = new Map(airlines.map((airline) => [String(airline._id), airline]));
    const items: Array<Record<string, any>> = [];
    for (const flight of flights) {
      const airline = airlineMap.get(String(flight.airlineId));
      const flightCabins = cabinMap.get(String(flight._id)) ?? [];
      const viable = flightCabins.filter((cabin) => cabin.capacity - cabin.heldSeats - cabin.bookedSeats >= passengers && (query.minPrice === undefined || cabin.price >= query.minPrice) && (query.maxPrice === undefined || cabin.price <= query.maxPrice));
      if (!airline || (query.maxStops !== undefined && flight.stops > query.maxStops) || !viable.length) continue;
      const durationMinutes = Math.round((flight.arrivalAt.getTime() - flight.departureAt.getTime()) / 60000);
      items.push({ ...flight, airline, departureAirport: origin, arrivalAirport: destination, durationMinutes, cabins: viable.map((cabin) => ({ ...cabin, availableSeats: cabin.capacity - cabin.heldSeats - cabin.bookedSeats })), lowestPrice: Math.min(...viable.map((cabin) => cabin.price)) });
    }
    const sortBy = query.sortBy ?? 'price';
    const direction = query.order === 'desc' ? -1 : 1;
    items.sort((a, b) => {
      const av = sortBy === 'duration' ? a.durationMinutes : sortBy === 'departure' ? +a.departureAt : sortBy === 'arrival' ? +a.arrivalAt : a.lowestPrice;
      const bv = sortBy === 'duration' ? b.durationMinutes : sortBy === 'departure' ? +b.departureAt : sortBy === 'arrival' ? +b.arrivalAt : b.lowestPrice;
      return (av - bv) * direction || String(a._id).localeCompare(String(b._id));
    });
    const page = Number(query.page ?? 1), limit = Number(query.limit ?? 10), start = (page - 1) * limit;
    return { items: items.slice(start, start + limit), page, limit, total: items.length, totalPages: Math.ceil(items.length / limit) };
  }

    async exportPassengers(flightId: string) {
    // We need to query the flightBookings collection directly (similar to how we did it in Admin)
    const bookings = await this.flightModel.db
      .collection('flightbookings')
      .find({ 'segments.flightId': new Types.ObjectId(flightId) })
      .toArray();

    const rows = [['Reference', 'Passenger Name', 'Date of Birth', 'Passport', 'Status']];
    
    for (const booking of bookings) {
      for (const passenger of booking.passengers || []) {
        rows.push([
          booking.reference || '',
          passenger.fullName || '',
          passenger.dateOfBirth ? new Date(passenger.dateOfBirth).toISOString().split('T')[0] : '',
          passenger.passportNumber || '',
          booking.status || '',
        ]);
      }
    }

    return rows.map((row) => row.join(',')).join('\n');
  }
}
