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
import { Booking } from '../bookings/schemas/booking.schema';
import { NotificationsService } from '../notifications/notifications.service';
import { Review } from './schemas/review.schema';

const REVIEW_SCAN_INTERVAL_MS = 5 * 60 * 1000;
const DEFAULT_RUNTIME_MINUTES = 150;
// Shows that ended longer ago than this are marked without asking, so the first
// deploy doesn't send review requests for old bookings.
const REVIEW_REQUEST_WINDOW_MS = 3 * 24 * 60 * 60 * 1000;

const showEndTime = (show: any) => {
  const start = new Date(show?.showDateTime).getTime();
  const runtime = Number(show?.movie?.runtime) || DEFAULT_RUNTIME_MINUTES;
  return start + runtime * 60 * 1000;
};

@Injectable()
export class ReviewsService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(ReviewsService.name);
  private scanTimer: NodeJS.Timeout | null = null;

  constructor(
    @InjectModel(Review.name) private reviewModel: Model<Review>,
    @InjectModel(Booking.name) private bookingModel: Model<Booking>,
    private notificationsService: NotificationsService,
  ) {}

  onModuleInit() {
    this.requestReviewsForEndedShows();
    this.scanTimer = setInterval(() => this.requestReviewsForEndedShows(), REVIEW_SCAN_INTERVAL_MS);
  }

  onModuleDestroy() {
    if (this.scanTimer) clearInterval(this.scanTimer);
    this.scanTimer = null;
  }

  // Runs when a user loads their notifications. On Vercel there is no long-running
  // process, so this is what reliably delivers the request after a show.
  async requestReviewsForUser(userId: string) {
    return this.sendReviewRequests({ user: userId });
  }

  // Background sweep for long-running servers, so people get the request
  // even before they next open the site.
  async requestReviewsForEndedShows() {
    return this.sendReviewRequests({});
  }

  // After a show ends, ask each paying customer once to rate the film
  private async sendReviewRequests(scope: Record<string, any>) {
    try {
      const candidates = await this.bookingModel
        .find({ ...scope, isPaid: true, reviewRequestedAt: null })
        .populate({ path: 'show', populate: { path: 'movie' } })
        .limit(500);

      const now = Date.now();
      let sent = 0;

      for (const booking of candidates) {
        const show = booking.show as any;
        if (!show?.showDateTime) continue;

        const endedAt = showEndTime(show);
        if (endedAt > now) continue;

        // Claim the booking first so two server instances never both send
        const claimed = await this.bookingModel.findOneAndUpdate(
          { _id: booking._id, reviewRequestedAt: null },
          { reviewRequestedAt: new Date() },
        );
        if (!claimed || now - endedAt > REVIEW_REQUEST_WINDOW_MS) continue;

        const movie = show.movie;
        await this.notificationsService.createBookingNotification({
          userId: booking.user.toString(),
          bookingId: booking._id.toString(),
          movieId: movie?._id?.toString?.() || '',
          posterPath: movie?.poster_path || '',
          kind: 'review',
          title: `How was ${movie?.title || 'the film'}?`,
          message: 'Rate it in a tap. Your review helps other moviegoers pick their next film.',
        });
        sent += 1;
      }

      if (sent > 0) this.logger.log(`Sent ${sent} review request(s)`);
    } catch (err) {
      this.logger.error('Failed to send review requests', err);
    }
  }

  async createOrUpdate(userId: string, body: { bookingId?: string; rating?: number; comment?: string }) {
    const rating = Number(body?.rating);
    if (!body?.bookingId) throw new BadRequestException('bookingId is required');
    if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
      throw new BadRequestException('Rating must be a whole number from 1 to 5');
    }

    const booking = await this.bookingModel
      .findOne({ _id: body.bookingId, user: userId, isPaid: true })
      .populate({ path: 'show', populate: { path: 'movie' } });
    if (!booking) throw new NotFoundException('Paid booking not found');

    const show = booking.show as any;
    if (showEndTime(show) > Date.now()) {
      throw new BadRequestException('You can review a film after the show ends');
    }

    const review = await this.reviewModel.findOneAndUpdate(
      { user: userId, booking: booking._id },
      {
        user: userId,
        booking: booking._id,
        movie: show.movie?._id?.toString?.() || String(show.movie),
        rating,
        comment: String(body.comment || '').slice(0, 500),
      },
      { upsert: true, new: true, setDefaultsOnInsert: true },
    );

    return { success: true, review };
  }

  async getMine(userId: string) {
    const reviews = await this.reviewModel
      .find({ user: userId })
      .select('booking movie rating comment createdAt')
      .lean();
    return { success: true, reviews };
  }

  async getForMovie(movieId: string) {
    const [summary] = await this.reviewModel.aggregate([
      { $match: { movie: movieId } },
      { $group: { _id: null, average: { $avg: '$rating' }, count: { $sum: 1 } } },
    ]);

    const latest = await this.reviewModel
      .find({ movie: movieId, comment: { $ne: '' } })
      .sort({ createdAt: -1 })
      .limit(10)
      .populate('user', 'name image')
      .lean();

    return {
      success: true,
      average: summary ? Math.round(summary.average * 10) / 10 : null,
      count: summary?.count || 0,
      reviews: latest.map((r: any) => ({
        _id: r._id,
        rating: r.rating,
        comment: r.comment,
        createdAt: r.createdAt,
        userName: r.user?.name || 'Moviegoer',
        userImage: r.user?.image || '',
      })),
    };
  }
}
