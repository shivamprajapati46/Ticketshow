import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';

import { Booking } from '../bookings/schemas/booking.schema';
import { createEntryCode } from '../bookings/entry-code';
import { Movie } from '../shows/schemas/movie.schema';
import { User } from './schemas/user.schema';

@Injectable()
export class UsersService {
  constructor(
    @InjectModel(Booking.name) private bookingModel: Model<Booking>,
    @InjectModel(Movie.name) private movieModel: Model<Movie>,
    @InjectModel(User.name) private userModel: Model<User>,
  ) {}

  async getUserBookings(userId: string) {
    const bookings = await this.bookingModel
      .find({ user: userId })
      .populate({
        path: 'show',
        populate: { path: 'movie' },
      })
      .sort({ createdAt: -1 });

    // Paid tickets carry the code shown as the entry QR at the theatre
    const withEntryCodes = bookings.map((booking) => {
      const plain = booking.toObject();
      return booking.isPaid
        ? { ...plain, entryCode: createEntryCode(booking._id.toString()) }
        : plain;
    });

    return { success: true, bookings: withEntryCodes };
  }

  async updateFavorite(userId: string, movieId: string) {
    const user = await this.userModel.findById(userId);
    if (!user) throw new NotFoundException('User not found');

    const favorites = user.favorites || [];
    user.favorites = favorites.includes(movieId)
      ? favorites.filter((id) => id !== movieId)
      : [...favorites, movieId];

    await user.save();
    return { success: true, message: 'Favorite movie updated', favorites: user.favorites };
  }

  async getFavorites(userId: string) {
    const user = await this.userModel.findById(userId);
    if (!user) throw new NotFoundException('User not found');

    const movies = await this.movieModel.find({ _id: { $in: user.favorites || [] } });
    return { success: true, movies };
  }
}
