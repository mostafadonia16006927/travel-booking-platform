import { api } from "./axios";
import { Passenger } from "@/types/booking";

export interface HoldPayload {
  flightId: string;
  cabinClass: string;
  adults: number;
  children: number;
  infants: number;
}

export interface HoldResponse {
  holdId: string;
  expiresAt: string;
}

export interface CreateBookingPayload {
  flightId: string;
  passengers: Passenger[];
  cabinClass?: string;
}

export interface FlightBooking {
  _id: string;
  reference?: string;
  status: string;
  totalPrice?: number;
  currency?: string;
  passengers?: Passenger[];
}

export const holdSeats = (data: HoldPayload): Promise<HoldResponse> =>
  api.post("/flight-bookings/hold", data).then((r) => r.data);

export const createFlightBooking = (
  data: CreateBookingPayload
): Promise<FlightBooking> =>
  api.post("/flight-bookings", data).then((r) => r.data);

export const getFlightBooking = (id: string): Promise<FlightBooking> =>
  api.get(`/flight-bookings/${id}`).then((r) => r.data);