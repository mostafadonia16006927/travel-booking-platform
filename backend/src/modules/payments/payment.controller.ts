import {
  Controller, Post, Get, Param, Body, Headers, BadRequestException, UseGuards, Req,NotFoundException
} from '@nestjs/common';
import type { RawBodyRequest } from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiOperation } from '@nestjs/swagger';
import { PaymentService } from './payment.service';
import { ConfigService } from '@nestjs/config';
import Stripe from 'stripe';
import type { Request } from 'express';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { CurrentUser } from '../../common/decorators/current-user.decorator';

@ApiTags('Payments')
@Controller('payments') // Removed 'api/' because main.ts handles it
export class PaymentController {
  private stripe: Stripe;

  constructor(
    private readonly paymentService: PaymentService,
    private readonly configService: ConfigService,
  ) {
    this.stripe = new Stripe(this.configService.get<string>('STRIPE_SECRET_KEY')!);
  }

  @Post()
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Create a payment for a booking (PAY-01)' })
  async createPayment(
    @Body() body: { bookingType: string; bookingId: string },
    @CurrentUser() user: { sub: string },
  ) {
    return this.paymentService.createPayment(body.bookingType, body.bookingId, user.sub);
  }

  @Get(':id')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get payment status (PAY-01)' })
  async getPayment(@Param('id') id: string, @CurrentUser() user: { sub: string }) {
    return this.paymentService.getPayment(id, user.sub);
  }

  @Post('webhook')
  @ApiOperation({ summary: 'Stripe webhook (PAY-01)' })
  async stripeWebhook(
    @Req() req: RawBodyRequest<Request>,
    @Headers('stripe-signature') signature: string,
  ) {
    const webhookSecret = this.configService.get<string>('STRIPE_WEBHOOK_SECRET');
    if (!signature || !webhookSecret || !req.rawBody) {
      throw new BadRequestException('Missing Stripe webhook signature or raw request body');
    }
    let event: Stripe.Event;
    try {
      event = this.stripe.webhooks.constructEvent(req.rawBody, signature, webhookSecret);
    } catch {
      throw new BadRequestException('Invalid Stripe webhook signature');
    }
    return this.paymentService.handleWebhook(event);
  }

  @Get('bookings/:type/:id/policies')
  @ApiOperation({ summary: 'Get booking policies (PAY-02)' })
  async getPolicies(@Param('type') type: string, @Param('id') id: string) {
    return this.paymentService.getBookingPolicies(type, id);
  }

  @Post('bookings/:type/:id/accept-policies')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Accept booking policies (PAY-02)' })
  async acceptPolicies(
    @Param('type') type: string,
    @Param('id') id: string,
    @CurrentUser() user: { sub: string },
  ) {
    return this.paymentService.acceptPolicies(type, id, user.sub);
  }

  @Get('refunds/:id')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get refund status (PAY-03)' })
  async getRefund(@Param('id') id: string) {
    return this.paymentService.getRefund(id);
  }
    @Post('simulate-webhook/:paymentId')
  @ApiOperation({ summary: 'Simulate Stripe webhook for local testing' })
  async simulateWebhook(@Param('paymentId') paymentId: string) {
    const payment = await this.paymentService['paymentModel'].findById(paymentId);
    if (!payment) throw new NotFoundException('Payment not found');
    
    await this.paymentService.handleWebhook({
      type: 'payment_intent.succeeded',
      data: {
        object: {
          id: payment.stripePaymentIntentId,
          amount: Math.round(payment.amount * 100),
          currency: payment.currency.toLowerCase(),
        },
      },
    } as any);

    return { message: 'Webhook simulated successfully' };
  }
    
    
}