import { api } from "./axios";
import { Payment } from "@/types/booking";

export interface CreatePaymentResult {
  paymentId: string;
  clientSecret: string;
}

export const createPayment = async (
  bookingId: string,
  bookingType: string = "flight" // <-- Add this second parameter
): Promise<CreatePaymentResult> => {
  const { data } = await api.post("/payments", {
    bookingType,
    bookingId,
  });
  return {
    paymentId: data.paymentId ?? data._id ?? data.id,
    clientSecret: data.clientSecret,
  };
};



export const retryPayment = async (
  paymentId: string
): Promise<CreatePaymentResult> => {
  const { data } = await api.post(`/payments/${paymentId}/retry`);
  return {
    paymentId: data.paymentId ?? data._id ?? data.id ?? paymentId,
    clientSecret: data.clientSecret,
  };
};

export const getPayment = (paymentId: string): Promise<Payment> =>
  api.get(`/payments/${paymentId}`).then((r) => r.data);