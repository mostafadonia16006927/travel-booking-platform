import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { FlightBooking } from './schemas/flight-booking.schema';
import { Flight } from '../flights/schemas/flight.schema';
import { Cabin } from '../flights/schemas/cabin.schema';
import { BookingStatus } from './enums/booking-status.enum';
import { CreateFlightBookingDto } from './dto/create-flight-booking.dto';
import { PaymentService } from '../payments/payment.service';
import { NotificationsService } from '../notifications/notifications.service';

type PassengerType = 'adult' | 'child' | 'infant';

interface FlightCabin {
  price: number;
  freeBaggageAllowance: number;
  maxBaggageWeightKg: number;
  extraBagPrice: number;
  maxExtraBagsPerPassenger: number;
}

interface FlightForBooking {
  _id: string;
  flightNumber: string;
  departureAirport: string;
  arrivalAirport: string;
  departureDate: Date;
  arrivalDate: Date;
  status: string;
  cabins: {
    category: string;
    price: number;
    freeBaggageAllowance: number;
    maxBaggageWeightKg: number;
    extraBagPrice: number;
    maxExtraBagsPerPassenger: number;
  }[];
}

export interface PassengerSummary {
  fullName: string;
  dateOfBirth: string;
  passengerType: PassengerType;
  extraBaggageBags: number;
  extraBaggageWeightKg: number;
  fare: number;
  baggageFee: number;
  total: number;
}

@Injectable()
export class FlightBookingsService {
  constructor(
    @InjectModel(FlightBooking.name) private bookingModel: Model<any>,
    @InjectModel(Flight.name) private flightModel: Model<any>,
    @InjectModel(Cabin.name) private cabinModel: Model<any>,
    private readonly paymentService: PaymentService,
    private readonly notificationsService: NotificationsService,
  ) {}

  calculatePassengerAge(dateOfBirth: string): number {
    const birthDate = new Date(dateOfBirth);
    const today = new Date();
    if (Number.isNaN(birthDate.getTime()) || birthDate > today) {
      throw new BadRequestException('Invalid passenger date of birth');
    }
    let age = today.getFullYear() - birthDate.getFullYear();
    const birthdayNotReached =
      today.getMonth() < birthDate.getMonth() ||
      (today.getMonth() === birthDate.getMonth() &&
        today.getDate() < birthDate.getDate());
    if (birthdayNotReached) age--;
    return age;
  }

  getPassengerType(dateOfBirth: string): PassengerType {
    const age = this.calculatePassengerAge(dateOfBirth);
    if (age < 2) return 'infant';
    if (age < 12) return 'child';
    return 'adult';
  }

  validatePassengers(passengers: CreateFlightBookingDto['passengers']) {
    if (!passengers || passengers.length === 0) {
      throw new BadRequestException('At least one passenger is required');
    }
    const types = passengers.map((passenger) =>
      this.getPassengerType(passenger.dateOfBirth),
    );
    const adults = types.filter((type) => type === 'adult').length;
    const infants = types.filter((type) => type === 'infant').length;
    if (adults === 0) {
      throw new BadRequestException('Every booking must contain at least one adult');
    }
    if (infants > adults) {
      throw new BadRequestException('The number of infants cannot exceed the number of adults');
    }
    return types;
  }

  buildSummary(
    flight: FlightForBooking,
    cabinCategory: string,
    dto: CreateFlightBookingDto,
  ) {
    if (!flight) throw new NotFoundException('Flight not found');
    if (flight.status !== 'Scheduled') throw new BadRequestException('This flight is not available for booking');

    const cabin = flight.cabins.find(
      (item) => item.category.toLowerCase() === cabinCategory.toLowerCase()
    );

    if (!cabin) {
      throw new BadRequestException(`Cabin ${cabinCategory} is unavailable`);
    }

    const passengerTypes = this.validatePassengers(dto.passengers);
    let total = 0;

    const passengerSummaries: PassengerSummary[] = dto.passengers.map(
      (passenger, index) => {
        const baggage = passenger.extraBaggage;
        const bags = baggage?.bags ?? 0;
        const weightPerBag = baggage?.weightPerBagKg ?? 0;
        const passengerType = passengerTypes[index];
        
        const fare = passengerType === 'infant' ? cabin.price * 0.1 : cabin.price;
        const baggageFee = bags * cabin.extraBagPrice;
        const passengerTotal = fare + baggageFee;
        
        total += passengerTotal;

        return {
          fullName: passenger.fullName,
          dateOfBirth: passenger.dateOfBirth,
          passengerType,
          extraBaggageBags: bags,
          extraBaggageWeightKg: weightPerBag,
          fare,
          baggageFee,
          total: passengerTotal,
        };
      },
    );

    return {
      flight: {
        id: flight._id,
        flightNumber: flight.flightNumber,
        departureAirport: flight.departureAirport,
        arrivalAirport: flight.arrivalAirport,
        departureDate: flight.departureDate,
        arrivalDate: flight.arrivalDate,
      },
      cabinCategory: cabin.category,
      passengers: passengerSummaries,
      total,
      currency: 'EGP',
    };
  }

  async getBookingSummary(dto: CreateFlightBookingDto) {
    const flight = await this.flightModel.findById(dto.flightId).lean();
    if (!flight) throw new NotFoundException('Flight not found');

    // JUST GET THE FIRST CABIN FOR THIS FLIGHT (Fixes the 5000 issue by using real DB data)
    const cabin = await this.cabinModel.findOne({ flightId: new Types.ObjectId(dto.flightId) }).lean();

    if (!cabin) {
      throw new NotFoundException('No cabins exist in the database for this flight.');
    }

    return this.buildSummary(
      {
        _id: String(flight._id),
        flightNumber: flight.flightNumber,
        departureAirport: String(flight.departureAirportId),
        arrivalAirport: String(flight.arrivalAirportId),
        departureDate: flight.departureAt,
        arrivalDate: flight.arrivalAt,
        status: flight.status === 'scheduled' ? 'Scheduled' : 'Cancelled',
        cabins: [
          {
            category: cabin.cabinClass,
            price: cabin.price, // Uses the exact price from DB
            freeBaggageAllowance: cabin.checkedBaggageKg || 0,
            maxBaggageWeightKg: 23,
            extraBagPrice: 500,
            maxExtraBagsPerPassenger: 2,
          },
        ],
      },
      cabin.cabinClass,
      dto,
    );
  }

  async createBooking(dto: CreateFlightBookingDto, userId: string) {
    const existing = await this.bookingModel.findOne({
      userId,
      'segments.flightId': dto.flightId,
      status: { $in: [BookingStatus.PENDING_PAYMENT, 'CONFIRMED'] }
    });
    if (existing) throw new BadRequestException('You already have an active booking for this flight.');

    const summary = await this.getBookingSummary(dto);

    const booking = await this.bookingModel.create({
      userId,
      segments: [
        {
          flightId: dto.flightId,
          airlineId: summary.flight.id,
          direction: 'OUTBOUND',
          cabin: summary.cabinCategory,
          farePerSeat: summary.total / dto.passengers.length,
          departureUtc: new Date(),
        },
      ],
      passengers: dto.passengers.map((p) => ({
        fullName: p.fullName,
        dateOfBirth: new Date(p.dateOfBirth),
        passportNumber: p.passportOrIdNumber,
        type: 'ADULT',
        extraBags: p.extraBaggage?.bags ?? 0,
        extraBagWeightKg: p.extraBaggage?.weightPerBagKg ?? 0,
      })),
      baggageFee: 0,
      totalAmount: summary.total,
      status: BookingStatus.PENDING_PAYMENT,
      reference: `BK-${Date.now()}`,
    });
    await this.notificationsService.send({
      userId: userId,
      type: 'booking_created',
      title: 'Flight Booking Created',
      body: `Your flight booking ${booking.reference} was created successfully!`,
    });
    

    return {
      ...booking.toObject(),
      totalPrice: summary.total,
      currency: 'EGP',
    };
  }

  async holdSeats(flightId: string, cabinClass: string, quantity: number, userId: string) {
    // 1. Find ANY cabin for this flight using the ID (Converted to ObjectId)
    const cabin = await this.cabinModel.findOne({ flightId: new Types.ObjectId(flightId) }).exec();

    if (!cabin) {
      throw new NotFoundException(`No cabins found for flight ID: ${flightId}`);
    }

    return {
      holdId: `hold-${Date.now()}`,
      cabinId: String(cabin._id),
      flightId,
      ownerId: userId,
      quantity,
      expiresAt: new Date(Date.now() + 15 * 60 * 1000),
      status: 'active',
    };
  }

  async getMyBookings(userId: string) {
    return this.bookingModel.find({ userId }).sort({ createdAt: -1 }).exec();
  }

  async cancelBooking(bookingId: string, userId: string) {
    const booking = await this.bookingModel.findOne({ _id: bookingId, userId });
    if (!booking) throw new NotFoundException('Booking not found');
    if (booking.status === 'CANCELLED') throw new BadRequestException('Booking is already cancelled');

    // 1. Calculate refund amount
    const refundAmount = booking.totalAmount || booking.totalPrice || 0;

    // 2. Call the payment service to create the refund record
    if (refundAmount > 0) {
      await this.paymentService.processCancellationRefund(
        bookingId, 
        'flight', 
        userId, 
        refundAmount
      );
    }

    // 3. Update the booking status
    booking.status = 'CANCELLED';
    await booking.save();

    return { message: 'Booking cancelled and refund processed successfully', booking };
  }



  async getBookingsForFlight(flightId: string) {
    return this.bookingModel.find({ 'segments.flightId': flightId }).sort({ createdAt: -1 }).exec();
  }
}