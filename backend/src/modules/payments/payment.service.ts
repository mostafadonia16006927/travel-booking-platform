import {
  Injectable,
  BadRequestException,
  NotFoundException,
  InternalServerErrorException,
} from '@nestjs/common';
import { Payment } from './schemas/payment.schema';
import { Refund } from './schemas/refund.schema';
import { PolicyAcceptance } from './schemas/policy-acceptance.schema';
import { FlightBooking } from '../flight-bookings/schemas/flight-booking.schema';
import { HotelBooking } from '../hotel-bookings/schemas/hotel-booking.schema';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { ConfigService } from '@nestjs/config';
import Stripe from 'stripe';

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
    this.stripe = new Stripe(
      this.configService.get<string>('STRIPE_SECRET_KEY')!,
    );
  }

  // Get booking model depending on booking type
  private getBookingModel(type: string): Model<any> {
    if (type === 'flight') {
      return this.flightBookingModel;
    }

    if (type === 'hotel') {
      return this.hotelBookingModel;
    }

    throw new BadRequestException('Invalid booking type');
  }

  // 1. CREATE PAYMENT
  async createPayment(
    bookingType: string,
    bookingId: string,
    userId: string,
  ) {
    const bookingModel = this.getBookingModel(bookingType);

    const booking = await bookingModel.findOne({
      _id: bookingId,
      userId: userId,
    });

    if (!booking) {
      throw new NotFoundException('Booking not found');
    }

    if (booking.status === 'confirmed') {
      throw new BadRequestException('Booking already confirmed');
    }

    if (booking.status !== 'pending') {
      throw new BadRequestException('Booking is not payable');
    }

    const amount = booking.totalPrice;

    if (!amount || amount <= 0) {
      throw new BadRequestException('Invalid booking amount');
    }

    // Stripe expects the amount in the smallest currency unit.
    // This example assumes EGP.
    const paymentIntent = await this.stripe.paymentIntents.create({
      amount: Math.round(amount * 100),
      currency: 'egp',
      metadata: {
        bookingId: bookingId,
        bookingType: bookingType,
        userId: userId,
      },
    });

    const payment = await this.paymentModel.create({
      userId: userId,
      bookingId: bookingId,
      bookingType: bookingType,
      amount: amount,
      currency: 'EGP',
      stripePaymentIntentId: paymentIntent.id,
      status: 'pending',
    });

    return {
      message: 'Payment created successfully',
      paymentId: payment._id,
      clientSecret: paymentIntent.client_secret,
      amount: amount,
      currency: 'EGP',
    };
  }

  // 2. GET PAYMENT STATUS
  async getPayment(paymentId: string, userId: string) {
    const payment = await this.paymentModel.findOne({
      _id: paymentId,
      userId: userId,
    });

    if (!payment) {
      throw new NotFoundException('Payment not found');
    }

    return payment;
  }

  // 3. HANDLE STRIPE WEBHOOK
  async handleWebhook(event: Stripe.Event) {
    if (
      event.type === 'payment_intent.succeeded' ||
      event.type === 'payment_intent.payment_failed'
    ) {
      const paymentIntent = event.data.object as Stripe.PaymentIntent;

      const payment = await this.paymentModel.findOne({
        stripePaymentIntentId: paymentIntent.id,
      });

      if (!payment) {
        throw new NotFoundException('Payment record not found');
      }

      if (payment.status !== 'pending') {
        return { message: 'Payment already processed' };
      }

      const bookingModel = this.getBookingModel(payment.bookingType);

      if (event.type === 'payment_intent.succeeded') {
        // Verify the amount and currency before confirming.
        if (
          paymentIntent.amount !== Math.round(payment.amount * 100) ||
          paymentIntent.currency !== payment.currency.toLowerCase()
        ) {
          throw new BadRequestException('Payment amount mismatch');
        }

        await this.paymentModel.updateOne(
          { _id: payment._id, status: 'pending' },
          { $set: { status: 'succeeded' } },
        );

        await bookingModel.updateOne(
          { _id: payment.bookingId, status: 'pending' },
          { $set: { status: 'confirmed' } },
        );
      } else {
        await this.paymentModel.updateOne(
          { _id: payment._id, status: 'pending' },
          { $set: { status: 'failed' } },
        );
      }
    }

    return { received: true };
  }

  // 4. GET BOOKING POLICIES
  async getBookingPolicies(type: string, bookingId: string) {
    const bookingModel = this.getBookingModel(type);

    const booking = await bookingModel.findById(bookingId);

    if (!booking) {
      throw new NotFoundException('Booking not found');
    }

    return {
      bookingId: booking._id,
      bookingType: type,
      policies: booking.policies,
    };
  }

  // 5. ACCEPT BOOKING POLICIES
  async acceptPolicies(
    type: string,
    bookingId: string,
    userId: string,
  ) {
    const bookingModel = this.getBookingModel(type);

    const booking = await bookingModel.findOne({
      _id: bookingId,
      userId: userId,
    });

    if (!booking) {
      throw new NotFoundException('Booking not found');
    }

    if (!booking.policies) {
      throw new BadRequestException('No policies available');
    }

    const acceptance = await this.policyAcceptanceModel.create({
      bookingId: bookingId,
      bookingType: type,
      userId: userId,
      acceptedAt: new Date(),
      policySnapshot: booking.policies,
    });

    return {
      message: 'Policies accepted successfully',
      acceptanceId: acceptance._id,
      acceptedAt: acceptance.acceptedAt,
    };
  }

  // 6. CALCULATE REFUND
  async calculateRefund(
    bookingId: string,
    bookingType: string,
    cancellationFeePercentage: number,
  ) {
    const bookingModel = this.getBookingModel(bookingType);

    const booking = await bookingModel.findById(bookingId);

    if (!booking) {
      throw new NotFoundException('Booking not found');
    }

    if (
      cancellationFeePercentage < 0 ||
      cancellationFeePercentage > 100
    ) {
      throw new BadRequestException('Invalid cancellation fee');
    }

    const totalAmount = booking.totalPrice;

    const cancellationFee =
      totalAmount * (cancellationFeePercentage / 100);

    const refundAmount = totalAmount - cancellationFee;

    return {
      bookingId,
      totalAmount,
      cancellationFee,
      refundAmount,
    };
  }

  // 7. PROCESS REFUND
  async processRefund(
    paymentId: string,
    cancellationFeePercentage: number,
  ) {
    const payment = await this.paymentModel.findById(paymentId);

    if (!payment) {
      throw new NotFoundException('Payment not found');
    }

    if (payment.status !== 'succeeded') {
      throw new BadRequestException(
        'Only successful payments can be refunded',
      );
    }

    const existingRefund = await this.refundModel.findOne({
      paymentId: paymentId,
    });

    if (existingRefund) {
      throw new BadRequestException('Refund already exists');
    }

    const calculation = await this.calculateRefund(
      payment.bookingId,
      payment.bookingType,
      cancellationFeePercentage,
    );

    const refund = await this.stripe.refunds.create({
      payment_intent: payment.stripePaymentIntentId,
      amount: Math.round(calculation.refundAmount * 100),
    });

    const refundRecord = await this.refundModel.create({
      paymentId: paymentId,
      bookingId: payment.bookingId,
      amount: calculation.refundAmount,
      cancellationFee: calculation.cancellationFee,
      stripeRefundId: refund.id,
      status: refund.status,
    });

    await this.paymentModel.updateOne(
      { _id: paymentId },
      { $set: { status: 'refunded' } },
    );

    return {
      message: 'Refund processed',
      refund: refundRecord,
      calculation,
    };
  }

  // 8. GET REFUND STATUS
  async getRefund(refundId: string) {
    const refund = await this.refundModel.findById(refundId);

    if (!refund) {
      throw new NotFoundException('Refund not found');
    }

    return refund;
  }
    // Implementation of the contract for M5
  async confirmPayment(dto: { bookingId: string; bookingType: 'flight' | 'hotel'; paymentIntentId: string }) {
    // For now, this is a placeholder that returns success.
    // In a real flow, this should verify the paymentIntent with Stripe.
    return { status: 'paid', paidAt: new Date() };
  }

  async createRefund(dto: { bookingId: string; bookingType: 'flight' | 'hotel'; reason: string }) {
    // For now, this is a placeholder that returns a fake refund.
    // In a real flow, you would find the payment and call processRefund.
    return { refundId: 'refund_123', amount: 0, status: 'pending' };
  }
}