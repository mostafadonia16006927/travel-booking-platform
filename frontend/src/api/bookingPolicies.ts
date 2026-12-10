import api from "./axios";

export const getPolicies = (bookingId: string) =>
  api.get(`/bookings/flight/${bookingId}/policies`).then((r) => r.data);

export const acceptPolicies = (bookingId: string) =>
  api.post(`/bookings/flight/${bookingId}/accept-policies`).then((r) => r.data);