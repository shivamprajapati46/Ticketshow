import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import axios from 'axios';

import { Show } from './schemas/show.schema';
import { Movie } from '../shows/schemas/movie.schema';

@Injectable()
export class ShowsService {
  constructor(
    @InjectModel(Show.name) private showModel: Model<Show>,
    @InjectModel(Movie.name) private movieModel: Model<Movie>,
  ) {}

  async getNowPlayingMovies(page = 1, limit = 10) {
    const safePage = Math.max(1, page);
    const safeLimit = Math.min(20, Math.max(1, limit));
    const tmdbPage = Math.ceil((safePage * safeLimit) / 20);

    const { data } = await axios.get(
      'https://api.themoviedb.org/3/movie/now_playing',
      {
        params: { page: tmdbPage },
        headers: {
          accept: 'application/json',
          Authorization: `Bearer ${process.env.TMDB_API_KEY}`,
        },
      },
    );

    const offsetInTmdbPage = ((safePage - 1) * safeLimit) % 20;
    const movies = (data.results || []).slice(
      offsetInTmdbPage,
      offsetInTmdbPage + safeLimit,
    );
    const totalPages = Math.ceil((data.total_results || movies.length) / safeLimit);

    return {
      success: true,
      movies,
      page: safePage,
      totalPages,
      totalResults: data.total_results || movies.length,
    };
  }

  private async ensureMovieExists(movieId: string) {
    let movie = await this.movieModel.findById(movieId);
    if (movie) return movie;

    const [details, credits] = await Promise.all([
      axios.get(`https://api.themoviedb.org/3/movie/${movieId}`, {
        headers: {
          Authorization: `Bearer ${process.env.TMDB_API_KEY_1}`,
          accept: 'application/json',
        },
      }),
      axios.get(`https://api.themoviedb.org/3/movie/${movieId}/credits`, {
        headers: {
          Authorization: `Bearer ${process.env.TMDB_API_KEY_1}`,
          accept: 'application/json',
        },
      }),
    ]);

    return this.movieModel.create({
      _id: movieId,
      title: details.data.title,
      overview: details.data.overview,
      poster_path: details.data.poster_path,
      backdrop_path: details.data.backdrop_path,
      genres: details.data.genres,
      casts: credits.data.cast,
      release_date: details.data.release_date,
      original_language: details.data.original_language,
      tagline: details.data.tagline || ' ',
      vote_average: details.data.vote_average,
      runtime: details.data.runtime,
    });
  }

  // 🟢 ADD NEW SHOW(S) (supports single movieId or bulk movieIds)
  async addShow(body) {
    const { movieId, movieIds, showsInput, showPrice } = body;
    const targetMovieIds: string[] = Array.isArray(movieIds) && movieIds.length > 0
      ? movieIds.map(String)
      : movieId
        ? [String(movieId)]
        : [];

    if (targetMovieIds.length === 0 || !Array.isArray(showsInput) || showsInput.length === 0) {
      return { success: false, message: 'Movies and showtimes are required.' };
    }

    await Promise.all(targetMovieIds.map((id) => this.ensureMovieExists(id)));

    const showsToCreate: any[] = [];
    for (const id of targetMovieIds) {
      for (const s of showsInput) {
        for (const time of s.time) {
          showsToCreate.push({
            movie: id,
            showDateTime: new Date(`${s.date}T${time}`),
            showPrice,
            occupiedSeats: {},
          });
        }
      }
    }

    if (showsToCreate.length) {
      await this.showModel.insertMany(showsToCreate);
    }

    return {
      success: true,
      message: `${showsToCreate.length} show(s) added across ${targetMovieIds.length} movie(s).`,
    };
  }

  // 🔵 GET ALL UPCOMING SHOWS
  async getShows() {
    const shows = await this.showModel
      .find({ showDateTime: { $gte: new Date() } })
      .populate('movie')
      .sort({ showDateTime: 1 });

    const unique = new Set(shows.map((s) => s.movie));
    return { success: true, shows: Array.from(unique) };
  }

  // 🔵 SEARCH ACTIVE SHOWS BY MOVIE TITLE OR GENRE
  async searchShows(query: string) {
    const q = (query || '').trim().toLowerCase();

    const shows = await this.showModel
      .find({ showDateTime: { $gte: new Date() } })
      .populate('movie')
      .sort({ showDateTime: 1 });

    const uniqueMoviesMap = new Map<string, any>();
    for (const s of shows) {
      const movie = s.movie as any;
      if (!movie || !movie._id) continue;
      if (!uniqueMoviesMap.has(movie._id.toString())) {
        uniqueMoviesMap.set(movie._id.toString(), movie);
      }
    }

    const allMovies = Array.from(uniqueMoviesMap.values());
    const matched = q
      ? allMovies.filter(
          (movie) =>
            movie.title?.toLowerCase().includes(q) ||
            movie.genres?.some((g: any) =>
              g.name?.toLowerCase().includes(q),
            ),
        )
      : allMovies;

    return {
      success: true,
      found: matched.length > 0,
      shows: matched,
    };
  }

  // 🔵 GET SPECIFIC MOVIE SHOWS
  async getShow(movieId: string) {
    const shows = await this.showModel.find({
      movie: movieId,
      showDateTime: { $gte: new Date() },
    });

    const movie = await this.movieModel.findById(movieId);
    const dateTime = {};

    shows.forEach((show) => {
      const date = show.showDateTime.toISOString().split('T')[0];
      if (!dateTime[date]) dateTime[date] = [];

      dateTime[date].push({
        time: show.showDateTime,
        showId: show._id,
      });
    });

    return { success: true, movie, dateTime };
  }
}
