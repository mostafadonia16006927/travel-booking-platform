import { api } from "./axios";

export const getPolicies = (bookingId: string) =>
  api.get(`/payments/bookings/flight/${bookingId}/policies`).then((r) => r.data);

export const acceptPolicies = (bookingId: string) =>
  api.post(`/payments/bookings/flight/${bookingId}/accept-policies`).then((r) => r.data);