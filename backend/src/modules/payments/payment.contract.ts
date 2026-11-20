export const PAYMENT_SERVICE = Symbol('PAYMENT_SERVICE');

// The DTOs M5 needs to know
export interface ConfirmPaymentDto {
  bookingId: string;
  bookingType: 'flight' | 'hotel';
  paymentIntentId: string;
}

export interface RefundDto {
  bookingId: string;
  bookingType: 'flight' | 'hotel';
  reason: string;
}

// The Interface M5 codes against
export interface PaymentService {
  confirmPayment(dto: ConfirmPaymentDto): Promise<{ status: string; paidAt: Date }>;
  createRefund(dto: RefundDto): Promise<{ refundId: string; amount: number; status: string }>;
}