import { Controller, Post, Req, Res } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import Stripe from 'stripe';
import { BookingsService } from '../bookings/bookings.services';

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

    try {
      if (event.type === 'checkout.session.completed') {
        const session = event.data.object as Stripe.Checkout.Session;
        const paymentIntentId =
          typeof session.payment_intent === 'string'
            ? session.payment_intent
            : session.payment_intent?.id || '';
        if (session?.metadata?.bookingId) {
          await this.bookingsService.confirmBookingById(
            session.metadata.bookingId,
            paymentIntentId,
          );
        }
      } else if (event.type === 'payment_intent.succeeded') {
        const paymentIntent = event.data.object as Stripe.PaymentIntent;
        const sessions = await this.stripe.checkout.sessions.list({
          payment_intent: paymentIntent.id,
          limit: 1,
        });
        const session = sessions.data[0];
        const bookingId =
          session?.metadata?.bookingId || paymentIntent?.metadata?.bookingId;

        if (bookingId) {
          await this.bookingsService.confirmBookingById(bookingId, paymentIntent.id);
        }
      }

      res.json({ received: true });
    } catch (err) {
      console.error('Webhook processing error:', err);
      res.status(500).send('Internal server error');
    }
  }
}
