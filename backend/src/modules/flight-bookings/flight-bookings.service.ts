
import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';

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
  // This method is intentionally independent of the database.
  // Connect it to M2's FlightsService in the next integration step.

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
      throw new BadRequestException(
        'At least one passenger is required',
      );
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

  createBookingSummary(
    flight: FlightForBooking,
    cabinCategory: string,
    dto: CreateFlightBookingDto,
  ) {
    if (!flight) {
      throw new NotFoundException('Flight not found');
    }

    if (flight.status !== 'Scheduled') {
      throw new BadRequestException(
        'This flight is not available for booking',
      );
    }

    const cabin = flight.cabins.find(
      (item) => item.category === cabinCategory,
    );

    if (!cabin) {
      throw new BadRequestException(
        'Selected cabin category is unavailable',
      );
    }

    const passengerTypes = this.validatePassengers(dto.passengers);

    let total = 0;

    const passengerSummaries: PassengerSummary[] =
      dto.passengers.map((passenger, index) => {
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
          if (
            weightPerBag <= 0 ||
            weightPerBag > cabin.maxBaggageWeightKg
          ) {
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

        // Infants pay 10% of the cabin fare and do not occupy a seat.
        const fare =
          passengerType === 'infant'
            ? cabin.price * 0.1
            : cabin.price;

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
      });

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
}
