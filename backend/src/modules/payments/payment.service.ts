import {
  Injectable,
  BadRequestException,
  NotFoundException,
} from '@nestjs/common';
import { PolicyAcceptance } from './schemas/policy-acceptance.schema';
import { FlightBooking } from '../flight-bookings/schemas/flight-booking.schema';
import { HotelBooking } from '../hotel-bookings/schemas/hotel-booking.schema';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { ConfigService } from '@nestjs/config';
import Stripe from 'stripe';
import { Refund, RefundStatus } from './schemas/refund.schema';
import {
  Payment,
  PaymentStatus,
} from './schemas/payment.schema';

@Injectable()
export class PaymentService {
  private stripe: Stripe;

  constructor(
    @InjectModel(Payment.name) private readonly paymentModel: Model<any>,
    @InjectModel(Refund.name) private readonly refundModel: Model<any>,
    @InjectModel(PolicyAcceptance.name) private readonly policyAcceptanceModel: Model<any>,
    @InjectModel(FlightBooking.name) private readonly flightBookingModel: Model<any>,
    @InjectModel(HotelBooking.name) private readonly hotelBookingModel: Model<any>,
    private readonly configService: ConfigService,
  ) {
    this.stripe = new Stripe(this.configService.get<string>('STRIPE_SECRET_KEY')!);
  }

  private getBookingModel(type: string): Model<any> {
    if (type === 'flight') return this.flightBookingModel;
    if (type === 'hotel') return this.hotelBookingModel;
    throw new BadRequestException('Invalid booking type');
  }

  // 1. CREATE PAYMENT
  async createPayment(bookingType: string, bookingId: string, userId: string) {
    const bookingModel = this.getBookingModel(bookingType);
    const booking = await bookingModel.findOne({ _id: bookingId, userId: userId });
    if (!booking) throw new NotFoundException('Booking not found');

    const status = String(booking.status).toUpperCase();

    if (status === 'CONFIRMED') {
      throw new BadRequestException('Booking already confirmed');
    }
    
    if (status !== 'PENDING' && status !== 'PENDING_PAYMENT' && status !== 'PENDING PAYMENT') {
      throw new BadRequestException(`Booking is not payable (current status: ${booking.status})`);
    }

    const amount = booking.totalAmount || booking.totalPrice;
    if (!amount || amount <= 0) throw new BadRequestException('Invalid booking amount');

    const paymentIntent = await this.stripe.paymentIntents.create({
      amount: Math.round(amount * 100),
      currency: 'egp',
      metadata: { bookingId, bookingType, userId },
    });

    const payment = await this.paymentModel.create({
      userId,
      bookingId,
      bookingType,
      amount,
      currency: 'EGP',
      stripePaymentIntentId: paymentIntent.id,
      status: 'PENDING',
    });

    return {
      message: 'Payment created successfully',
      paymentId: payment._id,
      clientSecret: paymentIntent.client_secret,
      amount,
      currency: 'EGP',
    };
  }

  // 2. GET PAYMENT STATUS
  async getPayment(paymentId: string, userId: string) {
    const payment = await this.paymentModel.findOne({ _id: paymentId, userId });
    if (!payment) throw new NotFoundException('Payment not found');
    return payment;
  }

  // 3. HANDLE STRIPE WEBHOOK
  async handleWebhook(event: Stripe.Event) {
    if (event.type === 'payment_intent.succeeded' || event.type === 'payment_intent.payment_failed') {
      const paymentIntent = event.data.object as Stripe.PaymentIntent;
      const payment = await this.paymentModel.findOne({ stripePaymentIntentId: paymentIntent.id });
      if (!payment) throw new NotFoundException('Payment record not found');
      if (payment.status !== 'PENDING') return { message: 'Payment already processed' };

      const bookingModel = this.getBookingModel(payment.bookingType);

      if (event.type === 'payment_intent.succeeded') {
        await this.paymentModel.updateOne({ _id: payment._id }, { $set: { status: 'SUCCEEDED' } });
        
        const newStatus = payment.bookingType === 'hotel' ? 'Confirmed' : 'CONFIRMED';
        await bookingModel.updateOne({ _id: payment.bookingId }, { $set: { status: newStatus } });
      } else {
        await this.paymentModel.updateOne({ _id: payment._id }, { $set: { status: 'FAILED' } });
      }
    }
    return { received: true };
  }

  // 4. GET BOOKING POLICIES
  async getBookingPolicies(type: string, bookingId: string) {
    return {
      bookingId,
      bookingType: type,
      policies: {
        cancellationPolicy: "Free cancellation up to 24 hours before departure.",
        baggagePolicy: "1 checked bag (23kg) and 1 carry-on (7kg) included."
      },
    };
  }

  // 5. ACCEPT BOOKING POLICIES
  async acceptPolicies(type: string, bookingId: string, userId: string) {
    const acceptance = await this.policyAcceptanceModel.create({
      bookingId: bookingId,
      bookingType: type,
      userId: userId,
      acceptedAt: new Date(),
    });
    return { message: 'Policies accepted', acceptanceId: acceptance._id };
  }

  // 6. CALCULATE REFUND
  async calculateRefund(bookingId: string, bookingType: string, cancellationFeePercentage: number) {
    const bookingModel = this.getBookingModel(bookingType);
    const booking = await bookingModel.findById(bookingId);
    if (!booking) throw new NotFoundException('Booking not found');
    
    const totalAmount = booking.totalAmount || booking.totalPrice;
    const cancellationFee = totalAmount * (cancellationFeePercentage / 100);
    const refundAmount = totalAmount - cancellationFee;
    return { bookingId, totalAmount, cancellationFee, refundAmount };
  }

  // 7. PROCESS REFUND (Manual Swagger test)
  async processRefund(paymentId: string, cancellationFeePercentage: number) {
    const payment = await this.paymentModel.findById(paymentId);
    if (!payment) throw new NotFoundException('Payment not found');
    if (payment.status !== 'SUCCEEDED') throw new BadRequestException('Only successful payments can be refunded');

    const existingRefund = await this.refundModel.findOne({ paymentId: new Types.ObjectId(paymentId) });
    if (existingRefund) throw new BadRequestException('Refund already exists');

    const calculation = await this.calculateRefund(payment.bookingId, payment.bookingType, cancellationFeePercentage);
    const refund = await this.stripe.refunds.create({
      payment_intent: payment.stripePaymentIntentId,
      amount: Math.round(calculation.refundAmount * 100),
    });

    const refundRecord = await this.refundModel.create({
      paymentId, bookingId: payment.bookingId, amount: calculation.refundAmount,
      cancellationFee: calculation.cancellationFee, stripeRefundId: refund.id, status: refund.status,
    });

    await this.paymentModel.updateOne({ _id: paymentId }, { $set: { status: 'REFUNDED' } });
    return { message: 'Refund processed', refund: refundRecord, calculation };
  }

  // 8. GET REFUND STATUS
  async getRefund(refundId: string) {
    const refund = await this.refundModel.findById(refundId);
    if (!refund) throw new NotFoundException('Refund not found');
    return refund;
  }

  // 9. PROCESS CANCELLATION REFUND (Called automatically when user cancels)
  
  async processCancellationRefund(
    bookingId: string,
    bookingType: 'flight' | 'hotel',
    userId: string,
    refundAmount: number,
  ) {
    console.log('=== PROCESS CANCELLATION REFUND ===');
    console.log({ bookingId, bookingType, userId, refundAmount });

    if (!Types.ObjectId.isValid(bookingId) ||
        !Types.ObjectId.isValid(userId)) {
      throw new BadRequestException('Invalid booking or user ID.');
    }

    if (refundAmount <= 0) {
      console.log('Zero refund amount. No refund document required.');
      return null;
    }

    // Support existing records stored as either ObjectId or string.
    const payment = await this.paymentModel.findOne({
      $and: [
        {
          $or: [
            { bookingId: new Types.ObjectId(bookingId) },
            { bookingId: bookingId },
          ],
        },
        { bookingType },
        { userId: new Types.ObjectId(userId) },
        { status: PaymentStatus.SUCCEEDED },
      ],
    });

    console.log('Matching payment:', payment);

    if (!payment) {
      throw new NotFoundException(
        'No successful payment found for this booking.',
      );
    }

    const existingRefund = await this.refundModel.findOne({
      paymentId: payment._id,
    });

    if (existingRefund) {
      console.log('Refund already exists:', existingRefund);
      return existingRefund;
    }

    if (refundAmount > payment.amount) {
      throw new BadRequestException(
        'Refund amount exceeds the payment amount.',
      );
    }

    if (!payment.stripePaymentIntentId) {
      throw new BadRequestException(
        'Payment has no Stripe payment intent.',
      );
    }

    // Process the real Stripe refund.
    const stripeRefund = await this.stripe.refunds.create({
      payment_intent: payment.stripePaymentIntentId,
      amount: Math.round(refundAmount * 100),
    });

    let refundStatus: RefundStatus;

    if (stripeRefund.status === 'succeeded') {
      refundStatus = RefundStatus.REFUNDED;
    } else if (stripeRefund.status === 'pending') {
      refundStatus = RefundStatus.PENDING;
    } else {
      refundStatus = RefundStatus.FAILED;
    }

    const refundRecord = await this.refundModel.create({
      paymentId: payment._id,
      bookingId: new Types.ObjectId(bookingId),
      bookingType,
      userId: new Types.ObjectId(userId),
      amount: refundAmount,
      status: refundStatus,
      stripeRefundId: stripeRefund.id,
    });

    console.log('Refund successfully saved:', refundRecord);

    return refundRecord;
  }

 
}