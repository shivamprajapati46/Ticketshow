import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Booking } from '../bookings/schemas/booking.schema';
import { Model } from 'mongoose';
import { Show } from '../shows/schemas/show.schema';
import { User } from '../users/schemas/user.schema';

const TOTAL_SEATS_PER_SHOW = 90;

export interface AnalyticsFilter {
  movieId?: string;
  startDate?: string;
  endDate?: string;
}

@Injectable()
export class AdminService {
  constructor(
    @InjectModel(Booking.name) private bookingModel: Model<Booking>,
    @InjectModel(Show.name) private showModel: Model<Show>,
    @InjectModel(User.name) private userModel: Model<User>,
  ) {}

  async isAdmin() {
    return { success: true, isAdmin: true };
  }

  async getDashboard() {
    const bookings = await this.bookingModel.find({ isPaid: true });
    const activeShows = await this.showModel
      .find({ showDateTime: { $gte: new Date() } })
      .populate('movie');

    const totalUsers = await this.userModel.countDocuments();

    return {
      success: true,
      dashboardData: {
        totalBookings: bookings.length,
        totalRevenue: bookings.reduce((a, b) => a + b.amount, 0),
        activeShows,
        totalUsers,
      },
    };
  }

  async getAnalytics(filter: AnalyticsFilter = {}) {
    const showQuery: Record<string, any> = {};

    if (filter.movieId) {
      showQuery.movie = filter.movieId;
    }

    if (filter.startDate || filter.endDate) {
      showQuery.showDateTime = {};
      if (filter.startDate) {
        showQuery.showDateTime.$gte = new Date(`${filter.startDate}T00:00:00.000Z`);
      }
      if (filter.endDate) {
        showQuery.showDateTime.$lte = new Date(`${filter.endDate}T23:59:59.999Z`);
      }
    }

    const [shows, allShowsForMovies, totalUsers] = await Promise.all([
      this.showModel.find(showQuery).populate('movie').sort({ showDateTime: 1 }),
      this.showModel.find({}).populate('movie'),
      this.userModel.countDocuments(),
    ]);

    const showIds = shows.map((s) => s._id);
    const bookings = showIds.length
      ? await this.bookingModel.find({ show: { $in: showIds } })
      : [];

    // Group bookings by showId
    const bookingsByShow = new Map<string, Booking[]>();
    for (const booking of bookings) {
      const key = booking.show.toString();
      const list = bookingsByShow.get(key) || [];
      list.push(booking);
      bookingsByShow.set(key, list);
    }

    // Available movies list for filter dropdown
    const moviesMap = new Map<string, { movieId: string; title: string }>();
    for (const s of allShowsForMovies) {
      const movieObj = s.movie as any;
      if (movieObj && movieObj._id) {
        const id = movieObj._id.toString();
        if (!moviesMap.has(id)) {
          moviesMap.set(id, { movieId: id, title: movieObj.title || 'Unknown' });
        }
      }
    }

    const movieAgg = new Map<
      string,
      {
        movieId: string;
        title: string;
        poster_path: string;
        totalShows: number;
        bookedSeats: number;
        remainingSeats: number;
        totalCapacity: number;
        occupancyPercent: number;
        totalBookings: number;
        revenue: number;
      }
    >();

    const showBreakdown = shows.map((show) => {
      const showId = show._id.toString();
      const movieObj = show.movie as any;
      const movieId = movieObj?._id?.toString() || String(show.movie);
      const movieTitle = movieObj?.title || 'Unknown Movie';
      const posterPath = movieObj?.poster_path || '';

      const occupiedCount = Object.keys(show.occupiedSeats || {}).length;
      const remainingSeatsCount = Math.max(0, TOTAL_SEATS_PER_SHOW - occupiedCount);
      const occupancyPercent = Math.round((occupiedCount / TOTAL_SEATS_PER_SHOW) * 100);

      const showBookings = bookingsByShow.get(showId) || [];
      const bookingRevenue = showBookings.reduce((sum, b) => sum + (b.amount || 0), 0);
      const revenue =
        bookingRevenue > 0 ? bookingRevenue : occupiedCount * (show.showPrice || 0);

      // Aggregate per movie
      const existingMovie = movieAgg.get(movieId) || {
        movieId,
        title: movieTitle,
        poster_path: posterPath,
        totalShows: 0,
        bookedSeats: 0,
        remainingSeats: 0,
        totalCapacity: 0,
        occupancyPercent: 0,
        totalBookings: 0,
        revenue: 0,
      };

      existingMovie.totalShows += 1;
      existingMovie.bookedSeats += occupiedCount;
      existingMovie.remainingSeats += remainingSeatsCount;
      existingMovie.totalCapacity += TOTAL_SEATS_PER_SHOW;
      existingMovie.totalBookings += showBookings.length;
      existingMovie.revenue += revenue;
      existingMovie.occupancyPercent = Math.round(
        (existingMovie.bookedSeats / existingMovie.totalCapacity) * 100,
      );

      movieAgg.set(movieId, existingMovie);

      return {
        showId,
        movieId,
        movieTitle,
        posterPath,
        showDateTime: show.showDateTime,
        showPrice: show.showPrice,
        bookedSeatsCount: occupiedCount,
        remainingSeatsCount,
        totalSeats: TOTAL_SEATS_PER_SHOW,
        occupancyPercent,
        totalBookings: showBookings.length,
        revenue,
      };
    });

    const movieBreakdown = Array.from(movieAgg.values()).sort(
      (a, b) => b.revenue - a.revenue,
    );

    const totalBookedSeats = showBreakdown.reduce((s, x) => s + x.bookedSeatsCount, 0);
    const totalRemainingSeats = showBreakdown.reduce((s, x) => s + x.remainingSeatsCount, 0);
    const totalCapacity = showBreakdown.length * TOTAL_SEATS_PER_SHOW;
    const totalRevenue = showBreakdown.reduce((s, x) => s + x.revenue, 0);

    return {
      success: true,
      summary: {
        totalMovies: movieBreakdown.length,
        totalShows: showBreakdown.length,
        totalBookings: bookings.length,
        totalBookedSeats,
        totalRemainingSeats,
        totalCapacity,
        totalRevenue,
        totalUsers,
      },
      movies: Array.from(moviesMap.values()),
      movieBreakdown,
      showBreakdown,
    };
  }

  async getAllShows() {
    const shows = await this.showModel
      .find({ showDateTime: { $gte: new Date() } })
      .populate('movie')
      .sort({ showDateTime: 1 });

    return { success: true, shows };
  }

  async getAllBookings() {
    const bookings = await this.bookingModel
      .find({})
      .populate('user')
      .populate({ path: 'show', populate: { path: 'movie' } })
      .sort({ createdAt: -1 });

    return { success: true, bookings };
  }
}
