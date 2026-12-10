import api from "./axios";
import {
  CreateBookingPayload,
  FlightBooking,
  HoldPayload,
  HoldResponse,
} from "@/types/booking";

export const holdSeats = (data: HoldPayload): Promise<HoldResponse> =>
  api.post("/flight-bookings/hold", data).then((r) => r.data);

export const createFlightBooking = (
  data: CreateBookingPayload
): Promise<FlightBooking> =>
  api.post("/flight-bookings", data).then((r) => r.data);

export const getFlightBooking = (id: string): Promise<FlightBooking> =>
  api.get(`/flight-bookings/${id}`).then((r) => r.data);