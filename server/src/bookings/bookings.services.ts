import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import Stripe from 'stripe';
import { Booking } from './schemas/booking.schema';
import { Show } from '../shows/schemas/show.schema';

const UNPAID_HOLD_MINUTES = 10;
const CLEANUP_INTERVAL_MS = 60 * 1000;

@Injectable()
export class BookingsService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(BookingsService.name);
  private cleanupTimer: NodeJS.Timeout | null = null;

  constructor(
    @InjectModel(Booking.name) private bookingModel: Model<Booking>,
    @InjectModel(Show.name) private showModel: Model<Show>,
  ) {}

  onModuleInit() {
    this.releaseExpiredUnpaidBookings();
    this.cleanupTimer = setInterval(
      () => this.releaseExpiredUnpaidBookings(),
      CLEANUP_INTERVAL_MS,
    );
  }

  onModuleDestroy() {
    if (this.cleanupTimer) {
      clearInterval(this.cleanupTimer);
      this.cleanupTimer = null;
    }
  }

  async releaseExpiredUnpaidBookings() {
    try {
      const cutoff = new Date(Date.now() - UNPAID_HOLD_MINUTES * 60 * 1000);
      const expiredBookings = await this.bookingModel.find({
        isPaid: false,
        createdAt: { $lte: cutoff },
      });

      if (expiredBookings.length === 0) return;

      for (const booking of expiredBookings) {
        const show = await this.showModel.findById(booking.show);
        if (show && show.occupiedSeats) {
          for (const seat of booking.bookedSeats || []) {
            delete show.occupiedSeats[seat];
          }
          show.markModified('occupiedSeats');
          await show.save();
        }
        await this.bookingModel.deleteOne({ _id: booking._id });
      }

      this.logger.log(
        `Released seats for ${expiredBookings.length} expired unpaid booking(s) (> ${UNPAID_HOLD_MINUTES}m)`,
      );
    } catch (err) {
      this.logger.error('Failed to release expired unpaid bookings', err);
    }
  }

  private getMovieName(movie: any): string {
    if (!movie) return 'Movie Ticket';
    if (typeof movie === 'string') return movie;
    if (movie.title) return movie.title;
    if (movie.name) return movie.name;
    return 'Movie Ticket';
  }

  async getOccupiedSeats(showId: string) {
    const show = await this.showModel.findById(showId);
    if (!show) throw new Error('Show not found');
    return show.occupiedSeats;
  }

  async checkSeatsAvailability(showId: string, seats: string[]) {
    const show = await this.showModel.findById(showId);
    if (!show) throw new Error('Show not found');

    const occupied = show.occupiedSeats || {};
    const conflict = seats.some((seat) => occupied[seat]);
    return !conflict;
  }

  async createBooking(userId: string, body, origin: string) {
    const { showId, selectedSeats } = body;

    const available = await this.checkSeatsAvailability(showId, selectedSeats);
    if (!available) {
      return { success: false, message: 'Selected seats are not available.' };
    }

    const show = await this.showModel.findById(showId).populate('movie');
    if (!show) throw new Error('Show not found');

    if (!show.occupiedSeats) show.occupiedSeats = {};

    const booking = await this.bookingModel.create({
      user: userId,
      show: showId,
      amount: show.showPrice * selectedSeats.length,
      bookedSeats: selectedSeats,
    });

    // assign seats
    selectedSeats.forEach((seat) => (show.occupiedSeats[seat] = userId));
    show.markModified('occupiedSeats');
    await show.save();

    const movieName = this.getMovieName(show.movie);

    const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!);

    const session = await stripe.checkout.sessions.create({
      success_url: `${origin}/my-bookings?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${origin}/my-bookings`,
      mode: 'payment',
      line_items: [
        {
          price_data: {
            currency: 'usd',
            product_data: { name: movieName },
            unit_amount: booking.amount * 100,
          },
          quantity: 1,
        },
      ],
      metadata: {
        bookingId: booking._id.toString(),
      },
      expires_at: Math.floor(Date.now() / 1000) + 30 * 60,
    });

    booking.paymentLink = session.url;
    await booking.save();

    return { success: true, url: session.url };
  }

  async verifyPayment(userId: string, sessionId: string) {
    if (!sessionId) {
      return { success: false, message: 'Missing sessionId' };
    }

    const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!);
    const session = await stripe.checkout.sessions.retrieve(sessionId);

    if (session.payment_status !== 'paid') {
      return { success: false, message: 'Payment is not completed yet' };
    }

    const bookingId = session.metadata?.bookingId;
    if (!bookingId) {
      return { success: false, message: 'Booking reference missing in session' };
    }

    const booking = await this.bookingModel.findOneAndUpdate(
      { _id: bookingId, user: userId },
      { isPaid: true, paymentLink: '' },
      { new: true },
    );

    if (!booking) {
      return { success: false, message: 'Booking not found' };
    }

    return { success: true, booking };
  }

  async cancelUnpaidBooking(userId: string, bookingId: string) {
    const booking = await this.bookingModel.findOne({ _id: bookingId, user: userId });
    if (!booking) {
      return { success: false, message: 'Booking not found' };
    }

    if (booking.isPaid) {
      return { success: false, message: 'Paid bookings cannot be cancelled here' };
    }

    const show = await this.showModel.findById(booking.show);
    if (show && show.occupiedSeats) {
      for (const seat of booking.bookedSeats || []) {
        delete show.occupiedSeats[seat];
      }
      show.markModified('occupiedSeats');
      await show.save();
    }

    await this.bookingModel.deleteOne({ _id: booking._id });
    return { success: true, message: 'Booking cancelled and seats released' };
  }
}
