import api from "./axios";
import { Payment } from "@/types/booking";

export const startPayment = async (bookingId: string) => {
  const { data } = await api.post("/payments", { bookingId });
  if (data.checkoutUrl) window.location.href = data.checkoutUrl; // adjust to Swagger
};

export const retryPayment = async (paymentId: string) => {
  const { data } = await api.post(`/payments/${paymentId}/retry`);
  if (data.checkoutUrl) window.location.href = data.checkoutUrl;
};

export const getPayment = (paymentId: string): Promise<Payment> =>
  api.get(`/payments/${paymentId}`).then((r) => r.data);