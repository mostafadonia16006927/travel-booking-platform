export type PassengerType = "adult" | "child" | "infant";

export interface Passenger {
  firstName: string;
  lastName: string;
  dateOfBirth: string; // YYYY-MM-DD
  type: PassengerType;
  extraBaggage: number;
}

export interface HoldPayload {
  flightId: string;
  cabinClass: string;
  adults: number;
  children: number;
  infants: number;
}

export interface HoldResponse {
  holdId: string;
  expiresAt: string; // ISO date
}

export interface CreateBookingPayload {
  flightId: string;
  holdId: string;
  cabinClass: string;
  passengers: Passenger[];
}

export interface FlightBooking {
  _id: string;
  reference?: string;
  status: string;
  totalPrice?: number;
  baggageFee?: number; // what the backend returns
  baseFare?: number; // optional, only if the backend ever sends it
  taxes?: number; // optional, only if the backend ever sends it
  currency?: string;
  passengers?: Passenger[];
}

export interface Payment {
  _id: string;
  bookingId: string;
  status: string; // e.g. pending, succeeded, failed, expired
  checkoutUrl?: string;
}