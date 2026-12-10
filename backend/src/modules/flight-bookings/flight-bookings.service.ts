import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { FlightBooking } from './schemas/flight-booking.schema';
import { Flight } from '../flights/schemas/flight.schema';
import { Cabin } from '../flights/schemas/cabin.schema';
import { BookingStatus } from './enums/booking-status.enum';
import { CreateFlightBookingDto } from './dto/create-flight-booking.dto';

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

    if (birthdayNotReached) {
      age--;
    }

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
      throw new BadRequestException(
        'Every booking must contain at least one adult',
      );
    }

    if (infants > adults) {
      throw new BadRequestException(
        'The number of infants cannot exceed the number of adults',
      );
    }

    return types;
  }

  // Helper method that calculates the summary from a flight object
  buildSummary(
    flight: FlightForBooking,
    cabinCategory: string,
    dto: CreateFlightBookingDto,
  ) {
    if (!flight) {
      throw new NotFoundException('Flight not found');
    }

    if (flight.status !== 'Scheduled') {
      throw new BadRequestException('This flight is not available for booking');
    }

    const cabin = flight.cabins.find((item) => item.category === cabinCategory);

    if (!cabin) {
      throw new BadRequestException('Selected cabin category is unavailable');
    }

    const passengerTypes = this.validatePassengers(dto.passengers);

    let total = 0;

    const passengerSummaries: PassengerSummary[] = dto.passengers.map(
      (passenger, index) => {
        const baggage = passenger.extraBaggage;
        const bags = baggage?.bags ?? 0;

        if (
          !Number.isInteger(bags) ||
          bags < 0 ||
          bags > cabin.maxExtraBagsPerPassenger
        ) {
          throw new BadRequestException(
            `Invalid extra baggage count for ${passenger.fullName}`,
          );
        }

        const weightPerBag = baggage?.weightPerBagKg ?? 0;

        if (bags > 0) {
          if (weightPerBag <= 0 || weightPerBag > cabin.maxBaggageWeightKg) {
            throw new BadRequestException(
              `Invalid baggage weight for ${passenger.fullName}`,
            );
          }
        }

        if (bags === 0 && weightPerBag !== 0) {
          throw new BadRequestException(
            'Baggage weight cannot be supplied without extra bags',
          );
        }

        const passengerType = passengerTypes[index];

        const fare =
          passengerType === 'infant' ? cabin.price * 0.1 : cabin.price;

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
      cabinCategory,
      passengers: passengerSummaries,
      total,
      currency: 'EGP',
    };
  }

  // Fetches from DB and calls buildSummary
  async getBookingSummary(dto: CreateFlightBookingDto) {
    const flight = await this.flightModel.findById(dto.flightId).lean();
    if (!flight) throw new NotFoundException('Flight not found');

    const cabin = await this.cabinModel
      .findOne({ flightId: dto.flightId })
      .lean();
    if (!cabin)
      throw new NotFoundException('No cabins available for this flight');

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
            price: cabin.price,
            freeBaggageAllowance: cabin.checkedBaggageKg,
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
    // 1. Check for existing active booking for this flight
    const existing = await this.bookingModel.findOne({
      userId,
      'segments.flightId': dto.flightId,
      status: { $in: [BookingStatus.PENDING_PAYMENT, 'CONFIRMED'] } // Using the enum
    });

    if (existing) {
      throw new BadRequestException('You already have an active booking for this flight.');
    }

    // 2. Calculate summary
    const summary = await this.getBookingSummary(dto); 

    // 3. Create booking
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

    return {
      ...booking.toObject(),
      totalPrice: summary.total,
      currency: 'EGP',
    };
  }

    async holdSeats(flightId: string, cabinClass: string, quantity: number, userId: string) {
    // 1. Try to find the cabin
    let cabin = await this.cabinModel.findOne({ 
      flightId, 
      cabinClass: { $regex: new RegExp(`^${cabinClass}$`, 'i') } 
    }).exec();

    // 2. If no cabin exists, create a dummy one for testing
    if (!cabin) {
      cabin = await this.cabinModel.create({
        flightId: flightId,
        cabinClass: cabinClass,
        capacity: 150,
        price: 5000,
        currency: 'USD',
        availableSeats: 150,
      });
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

    if (booking.status === 'CANCELLED') {
      throw new BadRequestException('Booking is already cancelled');
    }

    // For simplicity, we just set it to cancelled. 
    // In a real app, you would calculate the refund based on the flight date.
    booking.status = 'CANCELLED';
    await booking.save();

    return { message: 'Booking cancelled successfully', booking };
  }
    
    
   
}