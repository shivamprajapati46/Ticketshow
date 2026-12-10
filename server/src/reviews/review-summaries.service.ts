import { Injectable, Logger } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Movie } from '../shows/schemas/movie.schema';
import { digestReviews } from './review-digest';
import { ReviewSummarizer } from './review-summarizer';
import { ReviewSummary } from './schemas/review-summary.schema';
import { Review } from './schemas/review.schema';

// Below this many written reviews a summary would just repeat them
export const MIN_REVIEWS_FOR_SUMMARY = 3;
// Newest written reviews sent to the model
const MAX_REVIEWS_SENT = 60;
// At most one rewrite per movie in this window, however fast reviews arrive
const REWRITE_COOLDOWN_MS = 10 * 60 * 1000;
// After a failed attempt, wait this long before trying again
const RETRY_AFTER_FAILURE_MS = 5 * 60 * 1000;
// Longer than the API call can take (timeout x retries), so a crashed writer frees it
const LEASE_MS = 90 * 1000;

@Injectable()
export class ReviewSummariesService {
  private readonly logger = new Logger(ReviewSummariesService.name);
  private readonly summarizer = new ReviewSummarizer();

  constructor(
    @InjectModel(Review.name) private reviewModel: Model<Review>,
    @InjectModel(ReviewSummary.name) private summaryModel: Model<ReviewSummary>,
    @InjectModel(Movie.name) private movieModel: Model<Movie>,
  ) {}

  /**
   * Returns the movie's summary. With a Gemini key it is AI-written, saved, and
   * rewritten when the reviews change. Without one, or whenever no AI summary is
   * available, a free built-in summary is worked out from the reviews instead.
   * Runs inside the visitor's request (no background job), so it also works on
   * serverless hosting.
   */
  async getForMovie(movieId: string) {
    const reviews = await this.reviewModel
      .find({ movie: movieId, comment: { $ne: '' } })
      .sort({ updatedAt: -1 })
      .limit(MAX_REVIEWS_SENT)
      .select('rating comment updatedAt')
      .lean();

    if (reviews.length < MIN_REVIEWS_FOR_SUMMARY) {
      return { success: true, summary: null, reviewsNeeded: MIN_REVIEWS_FOR_SUMMARY - reviews.length };
    }

    const fingerprint = await this.fingerprintFor(movieId, reviews);
    let cached = this.summarizer.enabled
      ? await this.summaryModel.findOne({ movie: movieId }).lean()
      : null;

    if (this.summarizer.enabled && cached?.fingerprint !== fingerprint && this.mayRewrite(cached)) {
      cached = (await this.rewrite(movieId, reviews, fingerprint)) ?? cached;
    }

    if (cached?.summary) {
      return { success: true, summary: this.present(cached, fingerprint) };
    }

    // Built-in summary: cheap enough to work out on every request, so not saved
    const total = Number(fingerprint.split(':')[0]) || reviews.length;
    const digest = digestReviews(reviews.map((r) => ({ rating: r.rating, comment: r.comment })));
    return {
      success: true,
      summary: {
        text: digest.summary,
        liked: digest.liked,
        disliked: digest.disliked,
        reviewCount: total,
        generatedAt: new Date(),
        outdated: false,
        source: 'built-in',
      },
    };
  }

  // Changes whenever a written review is added, edited or removed
  private async fingerprintFor(movieId: string, newest: any[]) {
    const total = await this.reviewModel.countDocuments({ movie: movieId, comment: { $ne: '' } });
    const latest = newest[0]?.updatedAt ? new Date(newest[0].updatedAt).getTime() : 0;
    return `${total}:${latest}`;
  }

  private mayRewrite(cached: any) {
    if (!this.summarizer.enabled) return false;
    const now = Date.now();
    if (cached?.generatedAt && now - new Date(cached.generatedAt).getTime() < REWRITE_COOLDOWN_MS) return false;
    const failedRecently =
      cached?.lastAttemptAt &&
      (!cached.generatedAt || new Date(cached.lastAttemptAt) > new Date(cached.generatedAt)) &&
      now - new Date(cached.lastAttemptAt).getTime() < RETRY_AFTER_FAILURE_MS;
    return !failedRecently;
  }

  private async rewrite(movieId: string, reviews: any[], fingerprint: string) {
    const now = new Date();

    // Take the lease. Only one request at a time gets it; the rest keep showing
    // the previous summary instead of calling the API again.
    try {
      const lease = await this.summaryModel.findOneAndUpdate(
        { movie: movieId, $or: [{ generatingUntil: null }, { generatingUntil: { $lt: now } }] },
        { $set: { generatingUntil: new Date(now.getTime() + LEASE_MS), lastAttemptAt: now } },
        { upsert: true, new: true },
      );
      if (!lease) return null;
    } catch (err: any) {
      if (err?.code === 11000) return null; // another request holds the lease
      throw err;
    }

    try {
      const movie = await this.movieModel.findById(movieId).select('title').lean();
      const written = await this.summarizer.summarize(
        (movie as any)?.title || 'this film',
        reviews.map((r) => ({ rating: r.rating, comment: r.comment })),
      );
      if (!written) return null;

      const total = Number(fingerprint.split(':')[0]) || reviews.length;
      return await this.summaryModel
        .findOneAndUpdate(
          { movie: movieId },
          {
            $set: {
              ...written,
              reviewCount: total,
              fingerprint,
              generatedAt: new Date(),
            },
          },
          { new: true },
        )
        .lean();
    } finally {
      await this.summaryModel.updateOne({ movie: movieId }, { $set: { generatingUntil: null } });
    }
  }

  private present(doc: any, currentFingerprint: string) {
    return {
      text: doc.summary,
      liked: doc.liked || [],
      disliked: doc.disliked || [],
      reviewCount: doc.reviewCount,
      generatedAt: doc.generatedAt,
      // True while newer reviews are waiting for the next rewrite
      outdated: doc.fingerprint !== currentFingerprint,
      source: 'ai',
    };
  }
}
