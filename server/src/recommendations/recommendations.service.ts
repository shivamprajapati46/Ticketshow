import { CACHE_MANAGER } from '@nestjs/cache-manager';
import { BadRequestException, Inject, Injectable, Logger, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import axios from 'axios';
import type { Cache } from 'cache-manager';
import { Model } from 'mongoose';
import { Booking } from '../bookings/schemas/booking.schema';
import { Movie } from '../shows/schemas/movie.schema';
import { Show } from '../shows/schemas/show.schema';
import { User } from '../users/schemas/user.schema';
import {
  TMDB_GENRES,
  buildTasteProfile,
  explainTaste,
  genreName,
  scoreMovie,
  type Taste,
} from './taste-profile';

const MAX_SEARCHES_KEPT = 15;
const RESULTS_PER_ROW = 8;
const TMDB_CACHE_MS = 30 * 60 * 1000;
const UPCOMING_WINDOW_DAYS = 180;

const isoDate = (d: Date) => d.toISOString().slice(0, 10);

@Injectable()
export class RecommendationsService {
  private readonly logger = new Logger(RecommendationsService.name);

  constructor(
    @InjectModel(User.name) private userModel: Model<User>,
    @InjectModel(Booking.name) private bookingModel: Model<Booking>,
    @InjectModel(Show.name) private showModel: Model<Show>,
    @InjectModel(Movie.name) private movieModel: Model<Movie>,
    @Inject(CACHE_MANAGER) private cacheManager: Cache,
  ) {}

  async getForUser(userId: string) {
    const user = await this.userModel.findById(userId);
    if (!user) throw new NotFoundException('User not found');

    const now = new Date();
    const [paidBookings, favoriteMovies, showingIds] = await Promise.all([
      this.bookingModel
        .find({ user: userId, isPaid: true })
        .sort({ createdAt: -1 })
        .limit(30)
        .populate({ path: 'show', populate: { path: 'movie' } })
        .lean(),
      this.movieModel.find({ _id: { $in: user.favorites || [] } }).lean(),
      this.showModel.distinct('movie', { showDateTime: { $gte: now } }),
    ]);
    const nowShowing = await this.movieModel.find({ _id: { $in: showingIds } }).lean();

    const bookedMovies = paidBookings.map((b: any) => b.show?.movie).filter(Boolean);
    const taste = buildTasteProfile({
      chosenGenres: user.preferredGenres || [],
      bookedMovies,
      favoriteMovies,
      searches: user.recentSearches || [],
      catalog: nowShowing,
    });

    // Films you already have tickets for aren't worth recommending again
    const bookedIds = new Set(bookedMovies.map((m: any) => String(m._id)));
    const nowShowingPicks = nowShowing
      .filter((m: any) => !bookedIds.has(String(m._id)))
      .map((m: any) => ({
        movie: m,
        score: scoreMovie((m.genres || []).map((g: any) => g.id), m.vote_average, taste),
      }))
      .sort((a, b) => b.score - a.score)
      .slice(0, RESULTS_PER_ROW)
      .map(({ movie }) => movie);

    const comingSoon = await this.getUpcomingMatches(taste, now);

    return {
      success: true,
      genres: TMDB_GENRES,
      preferredGenres: user.preferredGenres || [],
      topGenres: taste.topGenres,
      reason: explainTaste(taste),
      nowShowing: nowShowingPicks,
      comingSoon,
    };
  }

  // Upcoming releases from TMDB in the person's top genres
  private async getUpcomingMatches(taste: Taste, now: Date) {
    const genreIds = taste.topGenres.map((g) => g.id).sort((a, b) => a - b);
    const cacheKey = `recs:upcoming:${genreIds.join('|') || 'popular'}:${isoDate(now)}`;
    const cached = await this.cacheManager.get<any[]>(cacheKey);
    if (cached) return cached;

    const until = new Date(now.getTime() + UPCOMING_WINDOW_DAYS * 24 * 60 * 60 * 1000);
    try {
      const { data } = await axios.get('https://api.themoviedb.org/3/discover/movie', {
        params: {
          // "|" means any of these genres
          with_genres: genreIds.join('|') || undefined,
          'primary_release_date.gte': isoDate(new Date(now.getTime() + 24 * 60 * 60 * 1000)),
          'primary_release_date.lte': isoDate(until),
          sort_by: 'popularity.desc',
          include_adult: false,
          language: 'en-US',
          page: 1,
        },
        headers: {
          Authorization: `Bearer ${process.env.TMDB_API_KEY_1 || process.env.TMDB_API_KEY}`,
          accept: 'application/json',
        },
        timeout: 8000,
      });

      const results = (data?.results || [])
        .filter((m: any) => m.poster_path)
        .map((m: any) => ({
          id: m.id,
          title: m.title,
          overview: m.overview,
          poster_path: m.poster_path,
          backdrop_path: m.backdrop_path,
          release_date: m.release_date,
          vote_average: m.vote_average,
          genres: (m.genre_ids || []).map((id: number) => ({ id, name: genreName(id) })),
          score: scoreMovie(m.genre_ids || [], 0, taste),
        }))
        .sort((a: any, b: any) => b.score - a.score)
        .slice(0, RESULTS_PER_ROW)
        .map(({ score, ...movie }: any) => movie);

      await this.cacheManager.set(cacheKey, results, TMDB_CACHE_MS);
      return results;
    } catch (err: any) {
      this.logger.warn(`TMDB discover failed: ${err?.message}`);
      return [];
    }
  }

  async setPreferredGenres(userId: string, genres: unknown) {
    if (!Array.isArray(genres)) throw new BadRequestException('genres must be a list of genre ids');
    const valid = new Set(TMDB_GENRES.map((g) => g.id));
    const clean = [...new Set(genres.map(Number))].filter((id) => valid.has(id)).slice(0, 8);
    await this.userModel.updateOne({ _id: userId }, { preferredGenres: clean });
    return { success: true, preferredGenres: clean };
  }

  // Keeps the latest searches, newest first, without repeats
  async recordSearch(userId: string, query: unknown) {
    const term = String(query || '').trim().toLowerCase().slice(0, 60);
    if (term.length < 2) return { success: true };
    await this.userModel.updateOne({ _id: userId }, { $pull: { recentSearches: term } });
    await this.userModel.updateOne(
      { _id: userId },
      { $push: { recentSearches: { $each: [term], $position: 0, $slice: MAX_SEARCHES_KEPT } } },
    );
    return { success: true };
  }
}
