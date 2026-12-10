import {
  BadRequestException,
  Injectable,
  Logger,
  NotFoundException,
  OnModuleDestroy,
  OnModuleInit,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import Stripe from 'stripe';
import { MailService } from '../mail/mail.service';
import { NotificationsService } from '../notifications/notifications.service';
import { Show } from '../shows/schemas/show.schema';
import { Booking } from './schemas/booking.schema';
import { MIN_TICKET_PRICE_INR } from './payment-limits';
import { readEntryCode } from './entry-code';

const UNPAID_HOLD_MINUTES = 10;
const CLEANUP_INTERVAL_MS = 60 * 1000;

const SILVER_ROWS = new Set(['A', 'B', 'C']);
const GOLD_ROWS = new Set(['D', 'E', 'F', 'G']);

export function getSeatTierPrice(
  basePrice: number,
  seatId: string,
  tierPrices?: { silver?: number; gold?: number; platinum?: number },
): number {
  const row = seatId.charAt(0).toUpperCase();
  if (SILVER_ROWS.has(row)) {
    return Math.round(tierPrices?.silver ?? basePrice);
  }
  if (GOLD_ROWS.has(row)) {
    return Math.round(tierPrices?.gold ?? basePrice * 1.3);
  }
  return Math.round(tierPrices?.platinum ?? basePrice * 1.6);
}

@Injectable()
export class BookingsService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(BookingsService.name);
  private cleanupTimer: NodeJS.Timeout | null = null;

  constructor(
    @InjectModel(Booking.name) private bookingModel: Model<Booking>,
    @InjectModel(Show.name) private showModel: Model<Show>,
    private mailService: MailService,
    private notificationsService: NotificationsService,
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
        status: 'pending',
        createdAt: { $lte: cutoff },
      });

      if (expiredBookings.length === 0) return;

      for (const booking of expiredBookings) {
        await this.releaseSeatsOnShow(booking.show.toString(), booking.bookedSeats || []);
        await this.bookingModel.deleteOne({ _id: booking._id });

        const show = await this.showModel.findById(booking.show).populate('movie');
        const movie = (show as any)?.movie;
        await this.notifyBooking(
          booking,
          movie,
          'Seat hold expired',
          `Payment wasn't completed within ${UNPAID_HOLD_MINUTES} minutes, so seats ${(booking.bookedSeats || []).join(', ')} for ${this.getMovieName(movie)} were released.`,
        );
      }

      this.logger.log(
        `Released seats for ${expiredBookings.length} expired unpaid booking(s) (> ${UNPAID_HOLD_MINUTES}m)`,
      );
    } catch (err) {
      this.logger.error('Failed to release expired unpaid bookings', err);
    }
  }

  private async releaseSeatsOnShow(showId: string, seats: string[]) {
    if (!seats.length) return;
    const unsetFields = Object.fromEntries(
      seats.map((seat) => [`occupiedSeats.${seat}`, '']),
    );
    await this.showModel.updateOne({ _id: showId }, { $unset: unsetFields });
  }

  // Booking updates must never break the booking itself, so failures are only logged
  private async notifyBooking(
    booking: any,
    movie: any,
    title: string,
    message: string,
  ) {
    try {
      const userId = booking.user?._id?.toString?.() || booking.user?.toString?.();
      if (!userId) return;
      await this.notificationsService.createBookingNotification({
        userId,
        bookingId: booking._id.toString(),
        movieId: movie?._id?.toString?.() || String(movie || ''),
        posterPath: movie?.poster_path || '',
        title,
        message,
      });
    } catch (err) {
      this.logger.error('Failed to create booking notification', err);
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
    if (!show) throw new NotFoundException('Show not found');
    return {
      success: true,
      occupiedSeats: Object.keys(show.occupiedSeats || {}),
    };
  }

  async createBooking(userId: string, body: any, origin: string) {
    const { showId, selectedSeats } = body;
    if (!showId || !Array.isArray(selectedSeats) || selectedSeats.length === 0) {
      throw new BadRequestException('showId and selectedSeats are required');
    }

    // Atomic seat lock: only succeeds if ALL selectedSeats are currently unoccupied
    const seatConditions = Object.fromEntries(
      selectedSeats.map((seat) => [`occupiedSeats.${seat}`, { $exists: false }]),
    );
    const seatUpdates = Object.fromEntries(
      selectedSeats.map((seat) => [`occupiedSeats.${seat}`, userId]),
    );

    const lockedShow = await this.showModel
      .findOneAndUpdate(
        { _id: showId, ...seatConditions },
        { $set: seatUpdates },
        { new: true },
      )
      .populate('movie');

    if (!lockedShow) {
      return { success: false, message: 'Selected seats are not available.' };
    }

    const totalAmount = selectedSeats.reduce(
      (sum, seat) =>
        sum + getSeatTierPrice(lockedShow.showPrice, seat, lockedShow.tierPrices),
      0,
    );

    if (totalAmount < MIN_TICKET_PRICE_INR) {
      await this.releaseSeatsOnShow(showId, selectedSeats);
      return {
        success: false,
        message: `Online payment needs a total of at least ₹${MIN_TICKET_PRICE_INR}. Add another seat or pick a different show.`,
      };
    }

    const booking = await this.bookingModel.create({
      user: userId,
      show: showId,
      amount: totalAmount,
      bookedSeats: selectedSeats,
      status: 'pending',
    });

    try {
      const movieName = this.getMovieName(lockedShow.movie);
      const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!);

      const session = await stripe.checkout.sessions.create({
        success_url: `${origin}/my-bookings?session_id={CHECKOUT_SESSION_ID}`,
        cancel_url: `${origin}/my-bookings`,
        mode: 'payment',
        line_items: [
          {
            price_data: {
              currency: 'inr',
              product_data: {
                name: `${movieName} (${selectedSeats.join(', ')})`,
              },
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

      await this.notifyBooking(
        booking,
        lockedShow.movie,
        'Seats held, payment pending',
        `Seats ${selectedSeats.join(', ')} for ${movieName} are held for ${UNPAID_HOLD_MINUTES} minutes. Pay from My bookings to confirm them.`,
      );

      return { success: true, url: session.url };
    } catch (err: any) {
      // Roll back atomic seat lock & pending booking if Stripe fails
      await this.releaseSeatsOnShow(showId, selectedSeats);
      await this.bookingModel.deleteOne({ _id: booking._id });
      this.logger.error(`Stripe checkout failed: ${err?.code || ''} ${err?.message || err}`);
      throw new BadRequestException(
        err?.code === 'amount_too_small'
          ? `Online payment needs a total of at least ₹${MIN_TICKET_PRICE_INR}. Add another seat or pick a different show.`
          : "Payment couldn't be started. Your seats were released, so please try again.",
      );
    }
  }

  async confirmBookingById(
    bookingId: string,
    _paymentIntentId = '',
    userId?: string,
  ) {
    const filter: Record<string, any> = { _id: bookingId, isPaid: false };
    if (userId) filter.user = userId;

    const booking = await this.bookingModel
      .findOneAndUpdate(
        filter,
        {
          isPaid: true,
          status: 'confirmed',
          paymentLink: '',
        },
        { new: true },
      )
      .populate('user')
      .populate({ path: 'show', populate: { path: 'movie' } });

    if (booking) {
      const userObj = booking.user as any;
      const showObj = booking.show as any;
      await this.notifyBooking(
        booking,
        showObj?.movie,
        'Booking confirmed',
        `You're booked for ${this.getMovieName(showObj?.movie)}, seats ${(booking.bookedSeats || []).join(', ')}. Your entry QR is in My bookings.`,
      );
      if (userObj?.email) {
        await this.mailService.sendBookingConfirmation({
          to: userObj.email,
          userName: userObj.name || 'Customer',
          movieTitle: this.getMovieName(showObj?.movie),
          showDateTime: showObj?.showDateTime || new Date(),
          seats: booking.bookedSeats || [],
          amount: booking.amount,
          bookingId: booking._id.toString(),
        });
      }
      return booking;
    }

    const alreadyFilter: Record<string, any> = { _id: bookingId };
    if (userId) alreadyFilter.user = userId;
    return this.bookingModel.findOne(alreadyFilter);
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

    const booking = await this.confirmBookingById(bookingId, '', userId);
    if (!booking) {
      return { success: false, message: 'Booking not found' };
    }

    return { success: true, booking };
  }

  // Used by theatre staff at the door: checks the QR and marks the ticket as used.
  async checkInWithEntryCode(code: string) {
    const bookingId = readEntryCode(code);
    if (!bookingId) {
      return { success: false, message: 'This QR code is not a valid TicketShow ticket.' };
    }

    const booking = await this.bookingModel
      .findById(bookingId)
      .populate('user', 'name email')
      .populate({ path: 'show', populate: { path: 'movie' } });

    if (!booking) return { success: false, message: 'Booking not found.' };
    if (!booking.isPaid) return { success: false, message: 'This booking has not been paid.' };

    const showObj = booking.show as any;
    const userObj = booking.user as any;
    const ticket = {
      bookingId: booking._id.toString(),
      movieTitle: this.getMovieName(showObj?.movie),
      showDateTime: showObj?.showDateTime,
      seats: booking.bookedSeats || [],
      guestName: userObj?.name || '',
    };

    if (booking.checkedInAt) {
      return {
        success: false,
        message: 'This ticket has already been used.',
        checkedInAt: booking.checkedInAt,
        ticket,
      };
    }

    // Only one scan can win, even if two staff scan at the same moment
    const updated = await this.bookingModel.findOneAndUpdate(
      { _id: booking._id, checkedInAt: null },
      { checkedInAt: new Date() },
      { new: true },
    );
    if (!updated) {
      return { success: false, message: 'This ticket has already been used.', ticket };
    }

    return { success: true, message: 'Entry allowed.', checkedInAt: updated.checkedInAt, ticket };
  }

  async cancelUnpaidBooking(userId: string, bookingId: string) {
    const booking = await this.bookingModel.findOne({ _id: bookingId, user: userId });
    if (!booking) {
      return { success: false, message: 'Booking not found' };
    }

    if (booking.isPaid) {
      return { success: false, message: 'Paid bookings cannot be cancelled here' };
    }

    await this.releaseSeatsOnShow(booking.show.toString(), booking.bookedSeats || []);
    await this.bookingModel.deleteOne({ _id: booking._id });
    return { success: true, message: 'Booking cancelled and seats released' };
  }
}
