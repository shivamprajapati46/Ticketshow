import {
  BadRequestException,
  Injectable,
  Logger,
  NotFoundException,
  OnModuleDestroy,
  OnModuleInit,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import Stripe from 'stripe';
import { MailService } from '../mail/mail.service';
import { NotificationsService } from '../notifications/notifications.service';
import { Show } from '../shows/schemas/show.schema';
import { Booking } from './schemas/booking.schema';
import { MIN_TICKET_PRICE_INR } from './payment-limits';
import { readEntryCode } from './entry-code';

const UNPAID_HOLD_MINUTES = 10;
const CLEANUP_INTERVAL_MS = 60 * 1000;
// Stripe won't let a Checkout session expire sooner than 30 minutes
const STRIPE_MIN_SESSION_MINUTES = 30;
const MAX_SEATS_PER_BOOKING = 10;
const SEAT_ID_PATTERN = /^[A-Z]{1,2}\d{1,3}$/;
// A UUID from the browser, or any similar opaque token
const IDEMPOTENCY_KEY_PATTERN = /^[A-Za-z0-9_-]{8,100}$/;

// released: seats freed. paid: payment won the race. kept: Stripe unreachable,
// retry later. gone: another process already released it.
type HoldOutcome = 'released' | 'paid' | 'kept' | 'gone';

const paymentIntentOf = (session: Stripe.Checkout.Session): string =>
  typeof session.payment_intent === 'string'
    ? session.payment_intent
    : session.payment_intent?.id || '';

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
  private stripeClient: Stripe | null = null;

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

  private get stripe(): Stripe {
    if (!this.stripeClient) {
      this.stripeClient = new Stripe(process.env.STRIPE_SECRET_KEY!);
    }
    return this.stripeClient;
  }

  // Runs every minute on a long-lived server. On serverless (Vercel) it also runs
  // for one show right before its seats are read or locked, so stale holds never
  // block other buyers even without the timer.
  async releaseExpiredUnpaidBookings(scope: { show?: string } = {}) {
    try {
      const now = new Date();
      const legacyCutoff = new Date(now.getTime() - UNPAID_HOLD_MINUTES * 60 * 1000);
      const expiredBookings = await this.bookingModel
        .find({
          ...scope,
          isPaid: false,
          status: 'pending',
          $or: [
            { paymentExpiresAt: { $lte: now } },
            // Bookings made before paymentExpiresAt existed
            { paymentExpiresAt: null, createdAt: { $lte: legacyCutoff } },
          ],
        })
        .limit(200);

      let released = 0;
      for (const booking of expiredBookings) {
        const outcome = await this.endUnpaidHold(booking);
        if (outcome !== 'released') continue;
        released += 1;

        const show = await this.showModel.findById(booking.show).populate('movie');
        const movie = (show as any)?.movie;
        await this.notifyBooking(
          booking,
          movie,
          'Seat hold expired',
          `Payment wasn't completed within ${UNPAID_HOLD_MINUTES} minutes, so seats ${(booking.bookedSeats || []).join(', ')} for ${this.getMovieName(movie)} were released.`,
        );
      }

      if (released > 0) {
        this.logger.log(`Released seats for ${released} expired unpaid booking(s)`);
      }
    } catch (err) {
      this.logger.error('Failed to release expired unpaid bookings', err);
    }
  }

  /**
   * Ends an unpaid hold without racing a payment that is completing right now.
   * 1. Close the Stripe checkout first, so no payment can land after seats are freed.
   *    If Stripe says it was already paid, confirm the booking instead.
   * 2. Delete the booking only if it is still unpaid (a confirmation that won the
   *    race keeps it), and only the caller that deleted it releases the seats.
   */
  private async endUnpaidHold(booking: any): Promise<HoldOutcome> {
    if (booking.stripeSessionId) {
      try {
        await this.stripe.checkout.sessions.expire(booking.stripeSessionId);
      } catch {
        // Expiring fails when the session is no longer open: find out why
        const session = await this.stripe.checkout.sessions
          .retrieve(booking.stripeSessionId)
          .catch(() => null);
        if (!session || session.status === 'open') return 'kept'; // try again later
        if (session.payment_status === 'paid') {
          await this.confirmBookingById(booking._id.toString(), paymentIntentOf(session));
          return 'paid';
        }
      }
    }

    const removed = await this.bookingModel.findOneAndDelete({ _id: booking._id, isPaid: false });
    if (!removed) {
      const stillThere = await this.bookingModel.exists({ _id: booking._id });
      return stillThere ? 'paid' : 'gone';
    }

    await this.releaseSeatsOnShow(removed.show.toString(), removed.bookedSeats || [], [
      removed._id.toString(),
      removed.user.toString(), // holds made before seats were keyed by booking
    ]);
    return 'released';
  }

  // Frees only seats still held by one of `holders`, so a late or repeated release
  // can never free seats that now belong to someone else.
  private async releaseSeatsOnShow(showId: string, seats: string[], holders: string[]) {
    if (!seats.length) return;
    await this.showModel.bulkWrite(
      seats.map((seat) => ({
        updateOne: {
          filter: { _id: showId, [`occupiedSeats.${seat}`]: { $in: holders } },
          update: { $unset: { [`occupiedSeats.${seat}`]: '' } },
        },
      })),
    );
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
    if (Types.ObjectId.isValid(showId)) {
      await this.releaseExpiredUnpaidBookings({ show: showId });
    }
    const show = await this.showModel.findById(showId);
    if (!show) throw new NotFoundException('Show not found');
    return {
      success: true,
      occupiedSeats: Object.keys(show.occupiedSeats || {}),
    };
  }

  async createBooking(userId: string, body: any, origin: string) {
    const { showId, idempotencyKey } = body;
    const selectedSeats = this.parseSeats(body.selectedSeats);
    if (!showId || !Types.ObjectId.isValid(showId)) {
      throw new BadRequestException('showId and selectedSeats are required');
    }
    if (idempotencyKey !== undefined && !IDEMPOTENCY_KEY_PATTERN.test(String(idempotencyKey))) {
      throw new BadRequestException('Invalid idempotency key');
    }

    // Same Pay attempt sent again (double tap, retry after a timeout): hand back the
    // booking it already created instead of making a second one.
    if (idempotencyKey) {
      const existing = await this.bookingModel.findOne({ user: userId, idempotencyKey });
      if (existing) return this.replayBooking(existing, origin);
    }

    await this.releaseExpiredUnpaidBookings({ show: showId });

    const show = await this.showModel.findById(showId).populate('movie');
    if (!show) throw new NotFoundException('Show not found');
    if (new Date(show.showDateTime).getTime() <= Date.now()) {
      return { success: false, message: 'This show has already started.' };
    }

    const totalAmount = selectedSeats.reduce(
      (sum, seat) => sum + getSeatTierPrice(show.showPrice, seat, show.tierPrices),
      0,
    );
    if (totalAmount < MIN_TICKET_PRICE_INR) {
      return {
        success: false,
        message: `Online payment needs a total of at least ₹${MIN_TICKET_PRICE_INR}. Add another seat or pick a different show.`,
      };
    }

    // The booking is created first so the unique (user, idempotencyKey) index settles
    // two identical requests arriving together: exactly one insert wins.
    let booking;
    try {
      booking = await this.bookingModel.create({
        user: userId,
        show: showId,
        amount: totalAmount,
        bookedSeats: selectedSeats,
        status: 'pending',
        paymentExpiresAt: new Date(Date.now() + UNPAID_HOLD_MINUTES * 60 * 1000),
        ...(idempotencyKey ? { idempotencyKey } : {}),
      });
    } catch (err: any) {
      if (err?.code === 11000 && idempotencyKey) {
        const existing = await this.bookingModel.findOne({ user: userId, idempotencyKey });
        if (existing) return this.replayBooking(existing, origin);
      }
      throw err;
    }
    const bookingId = booking._id.toString();

    // Atomic seat lock: succeeds only if every seat is free, and marks each seat with
    // this booking so only this booking can release it later.
    const lockedShow = await this.showModel.findOneAndUpdate(
      {
        _id: showId,
        ...Object.fromEntries(selectedSeats.map((seat) => [`occupiedSeats.${seat}`, { $exists: false }])),
      },
      { $set: Object.fromEntries(selectedSeats.map((seat) => [`occupiedSeats.${seat}`, bookingId])) },
    );
    if (!lockedShow) {
      await this.bookingModel.deleteOne({ _id: booking._id });
      return { success: false, message: 'Some of these seats were just taken. Pick different seats.' };
    }

    try {
      const movieName = this.getMovieName(show.movie);
      const session = await this.stripe.checkout.sessions.create(
        {
          success_url: `${origin}/my-bookings?session_id={CHECKOUT_SESSION_ID}`,
          cancel_url: `${origin}/my-bookings`,
          mode: 'payment',
          line_items: [
            {
              price_data: {
                currency: 'inr',
                product_data: { name: `${movieName} (${selectedSeats.join(', ')})` },
                unit_amount: booking.amount * 100,
              },
              quantity: 1,
            },
          ],
          metadata: { bookingId },
          payment_intent_data: { metadata: { bookingId } },
          // Stripe's shortest allowed lifetime. The hold ends sooner and closes the
          // session itself (see endUnpaidHold).
          expires_at: Math.floor(Date.now() / 1000) + STRIPE_MIN_SESSION_MINUTES * 60,
        },
        // A retried call for this booking returns the same session, never a second one
        { idempotencyKey: `checkout-${bookingId}` },
      );

      booking.paymentLink = session.url;
      booking.stripeSessionId = session.id;
      await booking.save();

      await this.notifyBooking(
        booking,
        show.movie,
        'Seats held, payment pending',
        `Seats ${selectedSeats.join(', ')} for ${movieName} are held for ${UNPAID_HOLD_MINUTES} minutes. Pay from My bookings to confirm them.`,
      );

      return {
        success: true,
        url: session.url,
        bookingId,
        paymentExpiresAt: booking.paymentExpiresAt,
      };
    } catch (err: any) {
      // Roll back the seat lock and the pending booking if Stripe fails
      await this.releaseSeatsOnShow(showId, selectedSeats, [bookingId]);
      await this.bookingModel.deleteOne({ _id: booking._id });
      this.logger.error(`Stripe checkout failed: ${err?.code || ''} ${err?.message || err}`);
      throw new BadRequestException(
        err?.code === 'amount_too_small'
          ? `Online payment needs a total of at least ₹${MIN_TICKET_PRICE_INR}. Add another seat or pick a different show.`
          : "Payment couldn't be started. Your seats were released, so please try again.",
      );
    }
  }

  // Seat ids become MongoDB field names, so only plain ids like "A1" or "J12" are allowed
  private parseSeats(input: unknown): string[] {
    if (!Array.isArray(input) || input.length === 0) {
      throw new BadRequestException('showId and selectedSeats are required');
    }
    const seats = [...new Set(input.map((seat) => String(seat).trim().toUpperCase()))];
    if (seats.length > MAX_SEATS_PER_BOOKING) {
      throw new BadRequestException(`You can book up to ${MAX_SEATS_PER_BOOKING} seats at a time.`);
    }
    if (!seats.every((seat) => SEAT_ID_PATTERN.test(seat))) {
      throw new BadRequestException('Invalid seat selection');
    }
    return seats;
  }

  private async replayBooking(existing: any, origin: string) {
    if (existing.isPaid) {
      return { success: true, url: `${origin}/my-bookings`, bookingId: existing._id.toString() };
    }

    // The first request may still be creating its Stripe session: wait briefly for it
    let booking = existing;
    for (let i = 0; i < 20 && !booking?.paymentLink; i += 1) {
      await new Promise((resolve) => setTimeout(resolve, 250));
      booking = await this.bookingModel.findById(existing._id);
    }
    if (!booking) {
      return { success: false, message: "That payment attempt didn't go through. Please try again." };
    }
    if (!booking.paymentLink) {
      return { success: false, message: 'Your booking is still being set up. Check My bookings in a moment.' };
    }
    return {
      success: true,
      url: booking.paymentLink,
      bookingId: booking._id.toString(),
      paymentExpiresAt: booking.paymentExpiresAt,
    };
  }

  /**
   * Called by the webhook and by verify-payment once Stripe says a checkout is paid.
   * If the booking is gone (its hold was released before the payment landed), the
   * money is refunded. The refund uses an idempotency key, so repeated webhooks
   * refund at most once.
   */
  async handlePaidCheckout(bookingId: string, paymentIntentId: string, userId?: string) {
    const booking = await this.confirmBookingById(bookingId, paymentIntentId, userId);
    if (booking || !paymentIntentId) return booking;

    try {
      await this.stripe.refunds.create(
        { payment_intent: paymentIntentId, reason: 'requested_by_customer' },
        { idempotencyKey: `refund-${paymentIntentId}` },
      );
      this.logger.warn(`Refunded ${paymentIntentId}: booking ${bookingId} no longer exists`);
    } catch (err: any) {
      this.logger.error(`Refund for ${paymentIntentId} failed: ${err?.message || err}`);
    }
    return null;
  }

  async confirmBookingById(
    bookingId: string,
    _paymentIntentId = '',
    userId?: string,
  ) {
    // Only an unpaid booking can be confirmed, so the webhook, its retries and
    // verify-payment can all call this and only one of them sends the email.
    const filter: Record<string, any> = { _id: bookingId, isPaid: false };
    if (userId) filter.user = userId;

    const booking = await this.bookingModel
      .findOneAndUpdate(
        filter,
        {
          isPaid: true,
          status: 'confirmed',
          paymentLink: '',
          paymentExpiresAt: null,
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

  // Stripe closed a checkout without payment (its own 30-minute limit)
  async handleExpiredCheckout(bookingId: string) {
    const booking = await this.bookingModel.findOne({ _id: bookingId, isPaid: false });
    if (booking) await this.endUnpaidHold(booking);
  }

  async verifyPayment(userId: string, sessionId: string) {
    if (!sessionId) {
      return { success: false, message: 'Missing sessionId' };
    }

    const session = await this.stripe.checkout.sessions.retrieve(sessionId);

    if (session.payment_status !== 'paid') {
      return { success: false, message: 'Payment is not completed yet' };
    }

    const bookingId = session.metadata?.bookingId;
    if (!bookingId) {
      return { success: false, message: 'Booking reference missing in session' };
    }

    const booking = await this.handlePaidCheckout(bookingId, paymentIntentOf(session), userId);
    if (!booking) {
      return {
        success: false,
        message: 'Your seat hold ended before the payment went through, so the payment has been refunded.',
      };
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

    const outcome = await this.endUnpaidHold(booking);
    if (outcome === 'paid') {
      return { success: false, message: "This booking was just paid, so it can't be cancelled." };
    }
    if (outcome === 'kept') {
      return { success: false, message: "Couldn't reach the payment provider. Try again in a moment." };
    }
    return { success: true, message: 'Booking cancelled and seats released' };
  }
}
