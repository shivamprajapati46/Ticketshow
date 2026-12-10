import { Controller, Post, Req, Res } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import Stripe from 'stripe';
import { BookingsService } from '../bookings/bookings.services';

const paymentIntentId = (session: Stripe.Checkout.Session): string =>
  typeof session.payment_intent === 'string'
    ? session.payment_intent
    : session.payment_intent?.id || '';

@Controller('stripe')
export class StripeController {
  private stripe: Stripe;

  constructor(
    private configService: ConfigService,
    private bookingsService: BookingsService,
  ) {
    this.stripe = new Stripe(this.configService.get<string>('STRIPE_SECRET_KEY')!);
  }

  @Post('webhook')
  async handleWebhook(@Req() req: any, @Res() res: any) {
    const sig = req.headers['stripe-signature'];

    let event: Stripe.Event;

    try {
      const payload = req.rawBody || req.body;
      event = this.stripe.webhooks.constructEvent(
        payload,
        sig,
        this.configService.get<string>('STRIPE_WEBHOOK_SECRET')!,
      );
    } catch (err: any) {
      console.error('Stripe webhook verification failed:', err.message);
      return res.status(400).send(`Webhook Error: ${err.message}`);
    }

    // Stripe may deliver an event more than once and in any order. Every handler
    // below is safe to repeat: confirming only acts on an unpaid booking, and
    // refunds carry an idempotency key.
    try {
      if (event.type === 'checkout.session.completed') {
        const session = event.data.object as Stripe.Checkout.Session;
        const bookingId = session.metadata?.bookingId;
        if (bookingId && session.payment_status === 'paid') {
          await this.bookingsService.handlePaidCheckout(bookingId, paymentIntentId(session));
        }
      } else if (event.type === 'checkout.session.expired') {
        const session = event.data.object as Stripe.Checkout.Session;
        if (session.metadata?.bookingId) {
          await this.bookingsService.handleExpiredCheckout(session.metadata.bookingId);
        }
      } else if (event.type === 'payment_intent.succeeded') {
        const paymentIntent = event.data.object as Stripe.PaymentIntent;
        let bookingId: string | undefined = paymentIntent.metadata?.bookingId;
        if (!bookingId) {
          const sessions = await this.stripe.checkout.sessions.list({
            payment_intent: paymentIntent.id,
            limit: 1,
          });
          bookingId = sessions.data[0]?.metadata?.bookingId;
        }
        if (bookingId) {
          await this.bookingsService.handlePaidCheckout(bookingId, paymentIntent.id);
        }
      }

      res.json({ received: true });
    } catch (err) {
      console.error('Webhook processing error:', err);
      res.status(500).send('Internal server error');
    }
  }
}
