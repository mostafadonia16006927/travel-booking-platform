import {
  Controller,
  Post,
  Get,
  Param,
  Body,
  Req,
  Headers,
  BadRequestException,
} from '@nestjs/common';

import { PaymentService } from './payment.service';
import { ConfigService } from '@nestjs/config';
import Stripe from 'stripe';
import { Request } from 'express';

@Controller()
export class PaymentController {
  private stripe: Stripe;

  constructor(
    private readonly paymentService: PaymentService,
    private readonly configService: ConfigService,
  ) {
    this.stripe = new Stripe(
      this.configService.get<string>('STRIPE_SECRET_KEY')!,
    );
  }

  // CREATE PAYMENT
  @Post('api/payments')
  async createPayment(
    @Body()
    body: {
      bookingType: string;
      bookingId: string;
    },
    @Req() req: any,
  ) {
    return this.paymentService.createPayment(
      body.bookingType,
      body.bookingId,
      req.user._id,
    );
  }

  // GET PAYMENT STATUS
  @Get('api/payments/:id')
  async getPayment(
    @Param('id') id: string,
    @Req() req: any,
  ) {
    return this.paymentService.getPayment(id, req.user._id);
  }

  // STRIPE WEBHOOK
  @Post('api/payments/webhook')
  async stripeWebhook(
    @Req() req: Request & { rawBody?: Buffer },
    @Headers('stripe-signature') signature: string,
  ) {
    const webhookSecret =
      this.configService.get<string>('STRIPE_WEBHOOK_SECRET');

    if (!signature || !webhookSecret || !req.rawBody) {
      throw new BadRequestException(
        'Missing Stripe webhook signature or raw request body',
      );
    }

    let event: Stripe.Event;

    try {
      event = this.stripe.webhooks.constructEvent(
        req.rawBody,
        signature,
        webhookSecret,
      );
    } catch {
      throw new BadRequestException('Invalid Stripe webhook signature');
    }

    return this.paymentService.handleWebhook(event);
  }

  // GET BOOKING POLICIES
  @Get('api/bookings/:type/:id/policies')
  async getPolicies(
    @Param('type') type: string,
    @Param('id') id: string,
  ) {
    return this.paymentService.getBookingPolicies(type, id);
  }

  // ACCEPT BOOKING POLICIES
  @Post('api/bookings/:type/:id/accept-policies')
  async acceptPolicies(
    @Param('type') type: string,
    @Param('id') id: string,
    @Req() req: any,
  ) {
    return this.paymentService.acceptPolicies(
      type,
      id,
      req.user._id,
    );
  }

  // GET REFUND STATUS
  @Get('api/refunds/:id')
  async getRefund(@Param('id') id: string) {
    return this.paymentService.getRefund(id);
  }
}